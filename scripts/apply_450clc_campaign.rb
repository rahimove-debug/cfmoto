#!/usr/bin/env ruby
require "json"

# Apply the approved 450CL-C cash campaign before the catalogue generators run.
# Every replacement is bound to a 450CL-C record or rendered component; an
# unrelated product that happens to cost 11,100 AZN, and the separate 450CL-C AMT
# and 450CL-C BOBBER models, must remain untouched.
#
# Updated 26 December 2026 for the selected units through 31 January 2027.
# When the campaign ends or selected stock is exhausted,
# remove this script from build_cloudflare.rb together with the "450cl-c"
# entries in apply_confirmed_price_presentation.rb and the audit.

ROOT = File.expand_path("..", __dir__)

PUBLIC_TEXT_PATHS = (
  [File.join(ROOT, "index.html")] +
  Dir.glob(File.join(ROOT, "{model,ru,motosiklet,kvadrosikl,buggy,model-muqayisesi}", "**", "*.html")) +
  Dir.glob(File.join(ROOT, "assets", "*.js")) +
  Dir.glob(File.join(ROOT, "aksesuar-konfiquratoru", "**", "*.{html,js,json,txt}"))
).uniq.freeze

OLD_PRICE = /11,100|(?<!\d)11100(?!\d)/

def replace_price_tokens(value)
  case value
  when String
    value.gsub("11,100", "10,600").gsub(/(?<!\d)11100(?!\d)/, "10600")
  when Integer
    value == 11_100 ? 10_600 : value
  else
    value
  end
end

def replace_deep!(value)
  replacements = 0
  return 0 if value.is_a?(Array) && value[0] == "$" && value[1] == "del"
  case value
  when Array
    value.map! do |child|
      if child.is_a?(String) || child.is_a?(Integer)
        changed = replace_price_tokens(child)
        replacements += 1 if changed != child
        changed
      else
        replacements += replace_deep!(child)
        child
      end
    end
  when Hash
    value.each do |key, child|
      # Final-state campaign markup keeps the public list price inside its
      # accessibility label. The approved presentation pass owns that label,
      # so a repeat build must not rewrite 11,100 there as 10,600.
      next if key == "listPrice" || key == "aria-label"
      if child.is_a?(String) || child.is_a?(Integer)
        changed = replace_price_tokens(child)
        replacements += 1 if changed != child
        value[key] = changed
      else
        replacements += replace_deep!(child)
      end
    end
  end
  replacements
end

def props_identify_450clc?(props)
  return false unless props.is_a?(Hash)

  props["slug"] == "450cl-c" ||
    %w[450cl-c 450clc].include?(props["id"]) ||
    props["value"] == "450CL-C" ||
    props["model"] == "450CL-C" ||
    props["href"].to_s.match?(%r{/model/450cl-c/?\z})
end

def deep_contains_450clc_name?(value)
  case value
  when String
    value == "450CL-C"
  when Array
    value.any? { |child| deep_contains_450clc_name?(child) }
  when Hash
    value.each_value.any? { |child| deep_contains_450clc_name?(child) }
  else
    false
  end
end

def schema_props_identify_450clc?(props)
  schema = props.is_a?(Hash) ? props.dig("dangerouslySetInnerHTML", "__html") : nil
  schema.is_a?(String) && schema.include?('"name":"450CL-C"')
end

def transform_rsc_450clc!(html)
  replacements = 0
  pattern = /(self\.__VINEXT_RSC_CHUNKS__\.push\()("(?:\\.|[^"\\])*")(\))/

  transformed = html.gsub(pattern) do
    before = Regexp.last_match(1)
    encoded = Regexp.last_match(2)
    after = Regexp.last_match(3)
    chunk = JSON.parse(encoded)

    lines = chunk.split("\n", -1).map do |line|
      match = line.match(/\A([0-9a-f]+:)([\[{].*)\z/)
      next line unless match

      begin
        node = JSON.parse(match[2])
      rescue JSON::ParserError
        next line
      end

      visit = lambda do |value|
        case value
        when Array
          props = value[3].is_a?(Hash) ? value[3] : nil
          identifies_model = value[2].to_s.downcase == "450cl-c" ||
            props_identify_450clc?(props) ||
            schema_props_identify_450clc?(props) ||
            (props&.fetch("className", nil) == "product-hero" && deep_contains_450clc_name?(value))
          if identifies_model
            replacements += replace_deep!(value)
          else
            value.each { |child| visit.call(child) }
          end
        when Hash
          if props_identify_450clc?(value) ||
              schema_props_identify_450clc?(value) ||
              (value["name"] == "450CL-C" && (value.key?("price") || value.key?("basePriceAzn")))
            replacements += replace_deep!(value)
          else
            value.each_value { |child| visit.call(child) }
          end
        end
      end
      visit.call(node)
      "#{match[1]}#{JSON.generate(node)}"
    end

    encoded_chunk = JSON.generate(lines.join("\n")).gsub("<", "\\u003c")
    "#{before}#{encoded_chunk}#{after}"
  end

  [transformed, replacements]
end


def transform_450clc_detail!(html)
  replacements = 0

  html = html.gsub(%r{<script type="application/ld\+json">(.*?)</script>}m) do |script|
    source = Regexp.last_match(1)
    begin
      schema = JSON.parse(source)
    rescue JSON::ParserError
      next script
    end
    unless schema["@type"] == "Product" && schema["name"] == "450CL-C"
      next script
    end

    price = schema.dig("offers", "price")
    if price.to_s == "11100"
      schema["offers"]["price"] = price.is_a?(String) ? "10600" : 10_600
      replacements += 1
    end
    schema["offers"]["priceValidUntil"] = "2027-01-31"
    %(<script type="application/ld+json">#{JSON.generate(schema)}</script>)
  end

  html = html.gsub(%r{<div class="product-price"[^>]*>.*?</div>}m) do |fragment|
    next fragment if fragment.include?("is-campaign") || fragment.include?("<del>")
    changed = replace_price_tokens(fragment)
    replacements += fragment.scan(OLD_PRICE).size if changed != fragment
    changed
  end

  html = html.gsub(%r{<section class="model-finance\b.*?</section>}m) do |fragment|
    next fragment if fragment.include?("is-campaign") || fragment.include?("<del>")
    changed = replace_price_tokens(fragment)
    replacements += fragment.scan(OLD_PRICE).size if changed != fragment
    changed
  end

  [html, replacements]
end

def transform_rendered_450clc!(html)
  replacements = 0
  # Prices can sit inside the linked card itself, a surrounding product card,
  # a comparison row, or a calculator option. Each fragment must explicitly
  # identify 450CL-C before its price is changed.
  %w[article tr option a].each do |tag|
    html = html.gsub(%r{<#{tag}\b[^>]*>.*?</#{tag}>}m) do |fragment|
      identifies_model = fragment.match?(%r{href="/(?:ru/)?model/450cl-c/?"}) ||
        fragment.include?('value="450CL-C"')
      unless identifies_model
        next fragment
      end

      next fragment if fragment.include?("is-campaign") || fragment.include?("<del>")
    changed = replace_price_tokens(fragment)
      replacements += fragment.scan(OLD_PRICE).size if changed != fragment
      changed
    end
  end
  [html, replacements]
end

updated_files = 0
updated_prices = 0
PUBLIC_TEXT_PATHS.each do |path|
  next unless File.file?(path)

  original = File.read(path, encoding: "UTF-8")
  content = original.dup
  replacements = 0

  if path.end_with?(".html")
    content, rendered = transform_rendered_450clc!(content)
    detail = 0
    if path.match?(%r{/(?:ru/)?model/450cl-c/index\.html\z})
      content, detail = transform_450clc_detail!(content)
    end
    content, rsc = transform_rsc_450clc!(content)
    replacements += rendered + detail + rsc
  elsif path.include?("/assets/")
    content = content.gsub(/\{slug:`450cl-c`,[^{}]*\}/) do |record|
      # An imported record can contain multiple list prices. JavaScript takes
      # the last one, so replace the whole price pair in this catalog record.
      changed = record.gsub(/,listPrice:\d+|,campaign:![01]/, "")
        .sub(/\bprice:\d+/, "price:10600,listPrice:11100,campaign:!0")
      replacements += record.scan(OLD_PRICE).size if changed != record
      changed
    end
  elsif path.include?("/aksesuar-konfiquratoru/")
    content = content.gsub(/\{id:"450clc",[^{}]*/) do |record|
      changed = replace_price_tokens(record)
      replacements += record.scan(OLD_PRICE).size if changed != record
      changed
    end
  end

  next if content == original

  File.write(path, content, mode: "w", encoding: "UTF-8")
  updated_files += 1
  updated_prices += replacements
end

model_page = File.read(File.join(ROOT, "model", "450cl-c", "index.html"), encoding: "UTF-8")
probe, rendered_remaining = transform_rendered_450clc!(model_page.dup)
probe, detail_remaining = transform_450clc_detail!(probe)
_probe, rsc_remaining = transform_rsc_450clc!(probe)
abort "450CL-C model page still contains a scoped old price" unless rendered_remaining + detail_remaining + rsc_remaining == 0
abort "450CL-C model page was not updated" unless model_page.include?("10,600") && model_page.include?("10600")

menu_bundles = Dir.glob(File.join(ROOT, "assets", "ProductMegaMenu-*.js"))
abort "450CL-C catalogue price missing" unless menu_bundles.any? { |path| File.read(path, encoding: "UTF-8").match?(/slug:`450cl-c`[^{}]*price:10600/) }
puts "450CL-C cash campaign applied: 11,100 → 10,600 AZN (#{updated_prices} scoped values in #{updated_files} files)"
