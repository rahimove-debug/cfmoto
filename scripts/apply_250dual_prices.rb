#!/usr/bin/env ruby
# frozen_string_literal: true

require "json"

ROOT = File.expand_path("..", __dir__)
BASE_PRICE = 4_950
ABS_PRICE = 5_490
# As on the CFLITE global specification sheet: the entry version ("Standart")
# has a carburettor and no ABS; the EFI + ABS version is fuel injected with ABS.
# Marketing copy names the versions "Standart" and "EFI + ABS"; the fuel and
# brake differences stay in the specification rows.
LOCALES = {
  "model/250dual/index.html" => [
    "Standart", "nağd", "Hesablayıcı Standart versiyanın qiymətinə əsaslanır.",
    "EFI + ABS versiyasında EFI, Standart versiyada karburator",
    "İki kanallı (yalnız EFI + ABS versiyasında)"
  ],
  "ru/model/250dual/index.html" => [
    "Стандарт", "наличными", "Расчёт выполнен для версии Стандарт.",
    "EFI в версии EFI + ABS, карбюратор в версии Стандарт",
    "Двухканальная (только в версии EFI + ABS)"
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

def update_offer(schema, base_name)
  return unless schema["@type"] == "Product" && schema["name"] == "CFMOTO 250DUAL"

  schema.fetch("offers")["price"] = BASE_PRICE
  schema["additionalProperty"] = [[base_name, BASE_PRICE], ["EFI + ABS", ABS_PRICE]].map do |name, price|
    { "@type" => "PropertyValue", "name" => name, "value" => azn(price) }
  end
end

if ARGV[0] == "--catalog"
  # The shared catalog, comparison table and finance calculators use the
  # entry variant, as on the two-variant CFLITE 250NK page.
  Dir.glob(File.join(ROOT, "assets", "ProductMegaMenu-*.js")).each do |path|
    update_file(path) do |content|
      content.gsub(/\{slug:`250dual`,[^{}]*\}/) { |record| record.sub(/\bprice:4800\b/, "price:#{BASE_PRICE}") }
    end
  end
  Dir.glob(File.join(ROOT, "aksesuar-konfiquratoru", "**", "page-*.js")).each do |path|
    update_file(path) do |content|
      content.gsub(/\{id:"250dual",[^{}]*\}/) { |record| record.sub(/\bbasePriceAzn:4800\b/, "basePriceAzn:#{BASE_PRICE}") }
    end
  end
  update_file(File.join(ROOT, "index.html")) do |html|
    html.gsub(%r{<(?:article|a|option)\b[^>]*>(?:(?!<(?:article|a|option)\b).)*?</(?:article|a|option)>}m) do |fragment|
      fragment.include?("CFMOTO 250DUAL") ? fragment.gsub("4,800", azn(BASE_PRICE).delete_suffix(" AZN")) : fragment
    end
  end
  LOCALES.each_key do |relative|
    update_file(File.join(ROOT, relative)) do |html|
      html.gsub("4,800", azn(BASE_PRICE).delete_suffix(" AZN")).gsub(/(?<!\d)4800(?!\d)/, BASE_PRICE.to_s)
    end
  end
  exit
end

dist = File.join(ROOT, "dist")
{
  "motosiklet/index.html" => "#{azn(BASE_PRICE)}-dən",
  "ru/motocikly/index.html" => "от #{azn(BASE_PRICE)}"
}.each do |relative, entry_price|
  update_file(File.join(dist, relative)) do |html|
    updated = html.sub(%r{(<h2>CFMOTO 250DUAL</h2><p>[^<]*</p><strong>)[^<]+(</strong>)}, "\\1#{entry_price}\\2")
    abort "250DUAL category card missing in #{relative}" unless updated.include?("<strong>#{entry_price}</strong>")
    updated
  end
end

{
  "model-muqayisesi/index.html" => "Standart",
  "ru/sravnenie-modeley/index.html" => "Стандарт"
}.each do |relative, base_name|
  update_file(File.join(dist, relative)) do |html|
    price = "#{base_name} · #{azn(BASE_PRICE)}<br/>EFI + ABS · #{azn(ABS_PRICE)}"
    deposits = [BASE_PRICE, ABS_PRICE].map { |value| "20% · #{azn(value / 5)}" }.join("<br/>")
    updated = html.sub(%r{(>CFMOTO 250DUAL</a></th><td>[^<]*</td>)<td>.*?</td><td>.*?</td>}, "\\1<td>#{price}</td><td>#{deposits}</td>")
    abort "250DUAL comparison row missing in #{relative}" unless updated.include?(price)
    updated
  end
end

LOCALES.each do |relative, (base_name, cash, finance_note, fuel_spec, abs_spec)|
  tags = [["small", "#{base_name} · #{cash}"], ["strong", azn(BASE_PRICE)],
          ["small", "EFI + ABS · #{cash}"], ["strong", azn(ABS_PRICE)]]
  update_file(File.join(dist, relative)) do |html|
    price_block = %(<div class="product-price">#{tags.map { |tag, value| "<#{tag}>#{value}</#{tag}>" }.join}</div>)
    html = html.sub(%r{<div class="product-price">.*?</div>}m, price_block)
    html = html.sub(%r{(<div class="model-finance-intro">.*?<h2>.*?</h2><p>)(.*?)(</p>)}m) do
      "#{Regexp.last_match(1)}#{Regexp.last_match(2)} #{finance_note}#{Regexp.last_match(3)}"
    end
    html = html.sub(%r{(<span>(?:Yanacaq sistemi|Топливная система)</span><strong>)[^<]*(</strong>)}, "\\1#{fuel_spec}\\2")
    html = html.sub(%r{(<span>ABS</span><strong>)[^<]*(</strong>)}, "\\1#{abs_spec}\\2")
    html = html.gsub(%r{<script type="application/ld\+json">(.*?)</script>}m) do
      schema = JSON.parse(Regexp.last_match(1))
      update_offer(schema, base_name)
      %(<script type="application/ld+json">#{JSON.generate(schema)}</script>)
    end
    hero_count = 0
    abs_count = 0
    fuel_count = 0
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
        props["price"] = BASE_PRICE
      end
      props.fetch("groups", []).each do |group|
        group.fetch("specs", []).each do |item|
          case item["label"]
          when "ABS"
            item["value"] = abs_spec
            abs_count += 1
          when "Yanacaq sistemi", "Топливная система"
            item["value"] = fuel_spec
            fuel_count += 1
          end
        end
      end
      schema_code = props.dig("dangerouslySetInnerHTML", "__html")
      if node[1] == "script" && props["type"] == "application/ld+json" && schema_code
        schema = JSON.parse(schema_code)
        update_offer(schema, base_name)
        props["dangerouslySetInnerHTML"]["__html"] = JSON.generate(schema)
      end
    end
    abort "250DUAL variant price missing for #{relative}" unless hero_count == 1 && html.include?(price_block)
    abort "250DUAL ABS specification missing for #{relative}" unless abs_count == 1
    abort "250DUAL fuel system specification missing for #{relative}" unless fuel_count == 1 && html.include?("<strong>#{fuel_spec}</strong>")
    abort "250DUAL version named after its fuel system in #{relative}" if html.match?(/(?:Standart|Стандарт) EFI|Karbürator ·|Карбюратор ·/)
    html
  end
end
