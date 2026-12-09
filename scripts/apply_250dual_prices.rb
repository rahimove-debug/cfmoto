#!/usr/bin/env ruby
# frozen_string_literal: true

require "json"

ROOT = File.expand_path("..", __dir__)
CARB_PRICE = 4_950
EFI_PRICE = 5_490
LOCALES = {
  "model/250dual/index.html" => [
    "Karbürator", "nağd", "Hesablayıcı karbürator versiyasının qiymətinə əsaslanır.",
    "EFI və ya karbürator (versiyaya görə)"
  ],
  "ru/model/250dual/index.html" => [
    "Карбюратор", "наличными", "Расчёт выполнен для карбюраторной версии.",
    "EFI или карбюратор (в зависимости от версии)"
  ]
}.freeze

def azn(price)
  "#{price.to_s.gsub(/(\d)(?=(?:\d{3})+\z)/, '\1,')} AZN"
end

def update_file(path)
  original = File.read(path, encoding: "UTF-8")
  updated = yield(original)
  File.write(path, updated, encoding: "UTF-8") if original != updated
end

def transform_flight(html)
  html.gsub(/(__VINEXT_RSC_CHUNKS__\.push\()("(?:\\.|[^"\\])*")(\))/) do
    prefix, encoded, suffix = Regexp.last_match.captures
    chunk = JSON.parse(encoded)
    lines = chunk.split("\n", -1).map do |line|
      match = line.match(/\A([0-9a-f]+:)([\[{].*)\z/)
      next line unless match

      node = JSON.parse(match[2])
      visit = lambda do |value|
        yield value
        case value
        when Array then value.each { |child| visit.call(child) }
        when Hash then value.each_value { |child| visit.call(child) }
        end
      end
      visit.call(node)
      match[1] + JSON.generate(node)
    end
    prefix + JSON.generate(lines.join("\n")).gsub("<", "\\u003c") + suffix
  end
end

def update_offer(schema, carb)
  return unless schema["@type"] == "Product" && schema["name"] == "CFMOTO 250DUAL"

  schema.fetch("offers")["price"] = CARB_PRICE
  schema["additionalProperty"] = [[carb, CARB_PRICE], ["EFI + ABS", EFI_PRICE]].map do |name, price|
    { "@type" => "PropertyValue", "name" => name, "value" => azn(price) }
  end
end

if ARGV[0] == "--catalog"
  # The shared catalog, comparison table and finance calculators use the
  # entry variant, as on the two-variant CFLITE 250NK page.
  Dir.glob(File.join(ROOT, "assets", "ProductMegaMenu-*.js")).each do |path|
    update_file(path) do |content|
      content.gsub(/\{slug:`250dual`,[^{}]*\}/) { |record| record.sub(/\bprice:4800\b/, "price:#{CARB_PRICE}") }
    end
  end
  Dir.glob(File.join(ROOT, "aksesuar-konfiquratoru", "**", "page-*.js")).each do |path|
    update_file(path) do |content|
      content.gsub(/\{id:"250dual",[^{}]*\}/) { |record| record.sub(/\bbasePriceAzn:4800\b/, "basePriceAzn:#{CARB_PRICE}") }
    end
  end
  update_file(File.join(ROOT, "index.html")) do |html|
    html.gsub(%r{<(?:article|a|option)\b[^>]*>(?:(?!<(?:article|a|option)\b).)*?</(?:article|a|option)>}m) do |fragment|
      fragment.include?("CFMOTO 250DUAL") ? fragment.gsub("4,800", azn(CARB_PRICE).delete_suffix(" AZN")) : fragment
    end
  end
  LOCALES.each_key do |relative|
    update_file(File.join(ROOT, relative)) do |html|
      html.gsub("4,800", azn(CARB_PRICE).delete_suffix(" AZN")).gsub(/(?<!\d)4800(?!\d)/, CARB_PRICE.to_s)
    end
  end
  exit
end

dist = File.join(ROOT, "dist")
{
  "motosiklet/index.html" => "#{azn(CARB_PRICE)}-dən",
  "ru/motocikly/index.html" => "от #{azn(CARB_PRICE)}"
}.each do |relative, entry_price|
  update_file(File.join(dist, relative)) do |html|
    updated = html.sub(%r{(<h2>CFMOTO 250DUAL</h2><p>[^<]*</p><strong>)[^<]+(</strong>)}, "\\1#{entry_price}\\2")
    abort "250DUAL category card missing in #{relative}" unless updated.include?("<strong>#{entry_price}</strong>")
    updated
  end
end

{
  "model-muqayisesi/index.html" => "Karbürator",
  "ru/sravnenie-modeley/index.html" => "Карбюратор"
}.each do |relative, carb|
  update_file(File.join(dist, relative)) do |html|
    price = "#{carb} · #{azn(CARB_PRICE)}<br/>EFI + ABS · #{azn(EFI_PRICE)}"
    deposits = [CARB_PRICE, EFI_PRICE].map { |value| "20% · #{azn(value / 5)}" }.join("<br/>")
    updated = html.sub(%r{(>CFMOTO 250DUAL</a></th><td>[^<]*</td>)<td>.*?</td><td>.*?</td>}, "\\1<td>#{price}</td><td>#{deposits}</td>")
    abort "250DUAL comparison row missing in #{relative}" unless updated.include?(price)
    updated
  end
end

LOCALES.each do |relative, (carb, cash, finance_note, fuel_system)|
  tags = [["small", "#{carb} · #{cash}"], ["strong", azn(CARB_PRICE)],
          ["small", "EFI + ABS · #{cash}"], ["strong", azn(EFI_PRICE)]]
  update_file(File.join(dist, relative)) do |html|
    price_block = %(<div class="product-price">#{tags.map { |tag, value| "<#{tag}>#{value}</#{tag}>" }.join}</div>)
    html = html.sub(%r{<div class="product-price">.*?</div>}m, price_block)
    html = html.sub(%r{(<div class="model-finance-intro">.*?<h2>.*?</h2><p>)(.*?)(</p>)}m) do
      "#{Regexp.last_match(1)}#{Regexp.last_match(2)} #{finance_note}#{Regexp.last_match(3)}"
    end
    html = html.sub(%r{(<span>(?:Yanacaq sistemi|Топливная система)</span><strong>)EFI(</strong>)}, "\\1#{fuel_system}\\2")
    html = html.gsub(%r{<script type="application/ld\+json">(.*?)</script>}m) do
      schema = JSON.parse(Regexp.last_match(1))
      update_offer(schema, carb)
      %(<script type="application/ld+json">#{JSON.generate(schema)}</script>)
    end
    hero_count = 0
    html = transform_flight(html) do |node|
      next unless node.is_a?(Array) && node[0] == "$" && node[3].is_a?(Hash)

      props = node[3]
      if props["className"] == "product-price"
        props["children"] = tags.map { |tag, value| ["$", tag, nil, { "children" => value }] }
        hero_count += 1
      end
      if props["className"] == "model-finance-intro"
        paragraph = props["children"].find { |child| child[1] == "p" && child.dig(3, "children").is_a?(String) }
        paragraph[3]["children"] += " #{finance_note}" if paragraph
      end
      if props["model"] == "CFMOTO 250DUAL" && props.key?("price")
        props["price"] = CARB_PRICE
      end
      props.fetch("groups", []).each do |group|
        spec = group.fetch("specs", []).find { |item| ["Yanacaq sistemi", "Топливная система"].include?(item["label"]) }
        spec["value"] = fuel_system if spec
      end
      props["children"] = fuel_system if node[1] == "strong" && props["children"] == "EFI"
      schema_code = props.dig("dangerouslySetInnerHTML", "__html")
      if node[1] == "script" && props["type"] == "application/ld+json" && schema_code
        schema = JSON.parse(schema_code)
        update_offer(schema, carb)
        props["dangerouslySetInnerHTML"]["__html"] = JSON.generate(schema)
      end
    end
    abort "250DUAL variant price missing for #{relative}" unless hero_count == 1 && html.include?(price_block)
    html
  end
end
