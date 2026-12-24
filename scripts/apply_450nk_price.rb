#!/usr/bin/env ruby
# frozen_string_literal: true

# User-confirmed 450NK price: 9,990 AZN (24 December 2026, previously 9,490).
# 9,490 AZN belonged to the 450NK alone, so catalogue pages are replaced by
# token; the calculator example is updated only on 450NK pages and rows.
ROOT = File.expand_path("..", __dir__)
PRICE = /(?<![\d,.])9,490(?!\d)|(?<![\d,.])9490(?!\d)/
paths = [File.join(ROOT, "index.html")] +
  Dir.glob(File.join(ROOT, "{model,ru,motosiklet,model-muqayisesi}", "**", "*.html")) +
  Dir.glob(File.join(ROOT, "assets", "ProductMegaMenu-*.js")) +
  Dir.glob(File.join(ROOT, "aksesuar-konfiquratoru", "**", "*.{html,js,json,txt}"))

changed = paths.uniq.count do |path|
  original = File.read(path, encoding: "UTF-8")
  html = original.gsub(PRICE) { |price| price.include?(",") ? "9,990" : "9990" }
  if path.end_with?("/model/450nk/index.html")
    html = html.gsub("3,796<!-- --> AZN", "3,996<!-- --> AZN")
      .gsub("6,548<!-- --> AZN", "6,893<!-- --> AZN")
      .gsub("546<!-- --> <small>AZN", "574<!-- --> <small>AZN")
  end
  html = html.gsub(%r{<tr>(?:(?!</tr>).)*/model/450nk/(?:(?!</tr>).)*</tr>}m) { |row| row.gsub("3,796 AZN", "3,996 AZN") }
  next false if html == original

  File.write(path, html, encoding: "UTF-8")
  true
end

%w[model/450nk ru/model/450nk].each do |page|
  html = File.read(File.join(ROOT, page, "index.html"), encoding: "UTF-8")
  ["9,990 AZN", '"price":9990', "3,996<!-- --> AZN", "6,893<!-- --> AZN"].each do |value|
    abort "450NK #{page} is missing #{value}" unless html.include?(value)
  end
  abort "450NK #{page} still has the old price" if html.match?(PRICE)
end
puts "450NK price 9,990 AZN confirmed (#{changed} files updated)"
