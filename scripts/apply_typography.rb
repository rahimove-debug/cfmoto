#!/usr/bin/env ruby
# frozen_string_literal: true

ROOT = File.expand_path("..", __dir__)
DIST = File.join(ROOT, "dist")
STYLESHEET = "/assets/cfmoto-typography-v4.css"
LEGACY_STYLESHEETS = %w[
  /assets/cfmoto-typography-v1.css
  /assets/cfmoto-typography-v2.css
  /assets/cfmoto-typography-v3.css
  /assets/cfmoto-typography-v4.css
].freeze
LINK = %(<link rel="stylesheet" href="#{STYLESHEET}"/>).freeze
LATIN_FACES = %w[light regular medium bold bold-flat-italic black black-italic].freeze
CYRILLIC_FILE = "arimo-cyrillic-v1.woff2"
FONT_FILES = [*LATIN_FACES.map { |face| "supreme-ll-#{face}-latin-az-v1.woff2" }, CYRILLIC_FILE].freeze
FONT_PRELOAD = %r{<link\b(?=[^>]*\bas="font")(?=[^>]*\bhref="/assets/fonts/(?:supreme-ll-[\w-]+-latin-az-v1|arimo-cyrillic-v1)\.woff2")[^>]*>}

def preload_font(filename, media = nil)
  media_attr = media ? %( media="#{media}") : ""
  %(<link rel="preload" as="font" href="/assets/fonts/#{filename}" type="font/woff2" crossorigin="anonymous"#{media_attr}/>)
end

stylesheet_path = File.join(ROOT, STYLESHEET.delete_prefix("/"))
base_css = File.read(File.join(ROOT, "assets", "cfmoto-typography-v3.css"))
# Only consult the larger file on mobile for glyphs omitted from its subset.
# Otherwise an unsupported symbol can make WebKit and Chrome download both.
extra_glyphs = "U+A1-A8,U+AA,U+AC-AD,U+AF,U+B4-B6,U+B8-BA,U+BC-BF,U+C3-C4,U+C6,U+CA,U+CC-CE,U+D0-D3,U+D5,U+D9,U+DB,U+DD-DF,U+E3-E4,U+E6,U+EA,U+EC-EE,U+F0-F3,U+F5,U+F7,U+F9,U+FB,U+FD-FF,U+300,U+302-304,U+306,U+308,U+30A-30C,U+312-313,U+323,U+326-328,U+32E,U+331,U+335-338,U+20A1,U+20A6,U+20B2,U+20B5,U+20BA,U+20BF,U+2215"
base_css = base_css.gsub(/@font-face\s*\{[^}]*\}/) do |face|
  next face unless face.match?(%r{/supreme-ll-(?:light|bold)-latin-az-v1\.woff2})
  rare = face.sub(/unicode-range:[^;]+;/, "unicode-range: #{extra_glyphs};")
  "@media (min-width: 768px) {#{face}}\n@media (max-width: 767px) {#{rare}}"
end
css = base_css + "\n" + File.read(File.join(ROOT, "assets", "mobile-fonts.css"))
File.write(stylesheet_path, css.gsub(%r{/\*(?!!).*?\*/}m, "").strip)

missing_fonts = FONT_FILES.reject do |name|
  File.file?(File.join(ROOT, "assets", "fonts", name))
end
abort "Missing corporate font files: #{missing_fonts.join(', ')}" unless missing_fonts.empty?

html_paths = Dir.glob(File.join(ROOT, "**", "*.html")).reject do |path|
  path.start_with?("#{DIST}/")
end.sort
abort "No HTML pages found for typography" if html_paths.empty?

html_paths.each do |path|
  html = File.read(path, encoding: "UTF-8")
  LEGACY_STYLESHEETS.each do |stylesheet|
    html.gsub!(%r{<link\s+rel="stylesheet"\s+href="#{Regexp.escape(stylesheet)}"\s*/?>}, "")
  end
  html.gsub!(FONT_PRELOAD, "")
  abort "Missing </head> in #{path.delete_prefix("#{ROOT}/")}" unless html.include?("</head>")

  ru = html.match?(/<html\b[^>]*\blang="ru"/)
  preload = preload_font(ru ? CYRILLIC_FILE : "supreme-ll-light-latin-az-v1.woff2")
  preload += preload_font("supreme-ll-bold-flat-italic-latin-az-v1.woff2", "(min-width: 581px)") if path == File.join(ROOT, "index.html")
  html.sub!("</head>", "#{preload}#{LINK}</head>")
  applied_links = html.scan(%r{<link\s+rel="stylesheet"\s+href="#{Regexp.escape(STYLESHEET)}"\s*/?>}).size
  abort "Typography link was not applied exactly once" unless applied_links == 1
  File.write(path, html, encoding: "UTF-8")
end

# The statically exported configurator also records stylesheet dependencies in
# React Server Component payloads. Keep those payloads aligned with the visible
# document so hydration cannot request the immutable v1 stylesheet again.
configurator_root = File.join(ROOT, "aksesuar-konfiquratoru")
configurator_payloads = Dir.glob(File.join(configurator_root, "**", "*"))
  .select { |path| File.file?(path) && %w[.html .txt .js .json].include?(File.extname(path)) }
configurator_payloads.each do |path|
  content = File.binread(path)
  updated = content.gsub(%r{/assets/cfmoto-typography-v[123]\.css}, STYLESHEET)
  File.binwrite(path, updated) unless updated == content
end

legacy_payloads = configurator_payloads.select do |path|
  File.binread(path).match?(%r{/assets/cfmoto-typography-v[123]\.css})
end
abort "Legacy configurator typography references remain: #{legacy_payloads.join(', ')}" unless legacy_payloads.empty?

puts "Applied CFMOTO corporate typography to #{html_paths.size} pages"
