#!/usr/bin/env ruby
# frozen_string_literal: true

require "fileutils"
require "json"
require "uri"
require_relative "domain_config"

ROOT = File.expand_path("..", __dir__)
ORIGIN = DomainConfig::SITE_ORIGIN
SLUG = "550cl-c"
NAME = "550CL-C"
PRICE = 12_590
PRICE_LABEL = "#{PRICE.to_s.gsub(/\B(?=(\d{3})+(?!\d))/, ",")} AZN"
MODEL_PATH = "/model/#{SLUG}/"
MODEL_URL = "#{ORIGIN}#{MODEL_PATH}"
OFFICIAL_URL = "https://cn.cfmoto.com/motorcycles/550cl-c"
PHOTO = "/models/#{SLUG}.webp"
MOBILE_PHOTO = "/models/#{SLUG}-mobile-680.webp"
CARD = "/models/cards/#{SLUG}.webp"
SOCIAL_IMAGE = "#{ORIGIN}/gallery/#{SLUG}-road.webp"
DESCRIPTION = "CFMOTO 550CL-C 526 cc mühərrikli kruizer modelidir. #{PRICE_LABEL}. Üç rəngə və texniki göstəricilərə baxın, satışa çıxma vaxtını öyrənin."
WHATSAPP = "https://wa.me/994512332484?text=#{URI.encode_www_form_component("Salam! CFMOTO 550CL-C modelinin satışa çıxma vaxtı barədə məlumat almaq istəyirəm.")}"
COLORS = {
  "Teal Green" => "teal-green",
  "Nebula Black" => "nebula-black",
  "Velocity Grey" => "velocity-grey"
}.freeze

FEATURES = [
  ["engine", "526 cc iki silindr", "Maye soyutmalı mühərrik 39 kW güc və 51 Nm fırlanma anı hasil edir."],
  ["tank", "710 mm oturacaq və 14 L çən", "Alçaq oturacaq və irəli yerləşdirilmiş ayaqlıqlar kruizerə xas rahat oturuş yaradır."],
  ["display", "Dairəvi TFT, ABS və TCS", "3,6 düymlük TFT ekran sürüş məlumatlarını göstərir. ABS və dartıya nəzarət sistemi standartdır."]
].freeze

SPECS = {
  "Mühərrik və ötürmə" => {
    "Tip" => "Sıralı iki silindr, maye soyutma",
    "İş həcmi" => "526 cc",
    "Maksimum güc" => "39 kW / 9.000 dövr/dəq",
    "Maksimum fırlanma anı" => "51 Nm / 6.000 dövr/dəq",
    "Ötürmə" => "6 pillə, kəmərli son ötürmə"
  },
  "Ölçülər və çəki" => {
    "Oturacaq hündürlüyü" => "710 mm",
    "Təkər bazası" => "1.520 mm",
    "Klirens" => "160 mm",
    "Hazır çəki" => "195 kq",
    "Yanacaq çəni" => "14 L"
  },
  "Avadanlıq" => {
    "Ön asqı" => "Tərs tipli teleskopik çəngəl",
    "Arxa asqı" => "Mərkəzi monoamortizator",
    "Təkərlər" => "16 düym ön və arxa",
    "Ekran" => "3,6 düymlük dairəvi TFT",
    "Sürüşə dəstək" => "ABS və TCS"
  }
}.freeze

def insert_before_model(source, pattern, anchor, entry, label)
  return source.sub(pattern, entry) if source.match?(pattern)

  abort "#{label}: 450CL-C anchor not found" unless source.match?(anchor)
  source.sub(anchor) { |match| entry + match }
end

def schema
  {
    "@context" => "https://schema.org",
    "@graph" => [
      {
        "@type" => "BreadcrumbList",
        "itemListElement" => [
          { "@type" => "ListItem", "position" => 1, "name" => "Ana səhifə", "item" => "#{ORIGIN}/" },
          { "@type" => "ListItem", "position" => 2, "name" => "Motosikletlər", "item" => "#{ORIGIN}/motosiklet/" },
          { "@type" => "ListItem", "position" => 3, "name" => NAME, "item" => MODEL_URL }
        ]
      },
      {
        "@type" => "Product",
        "name" => "CFMOTO #{NAME}",
        "model" => NAME,
        "sku" => "CF500-15",
        "brand" => { "@type" => "Brand", "name" => "CFMOTO" },
        "category" => "Motosiklet · Cruiser",
        "url" => MODEL_URL,
        "description" => DESCRIPTION,
        "image" => [SOCIAL_IMAGE, "#{ORIGIN}#{PHOTO}"],
        "offers" => {
          "@type" => "Offer", "url" => MODEL_URL, "price" => PRICE, "priceCurrency" => "AZN",
          "availability" => "https://schema.org/OutOfStock", "itemCondition" => "https://schema.org/NewCondition",
          "seller" => { "@type" => "Organization", "name" => "CFMOTO Azerbaijan — SAZMOTO MMC", "url" => "#{ORIGIN}/" }
        }
      }
    ]
  }
end

def model_page(template)
  header = template[%r{<div class="topline">.*?</header>}m]
  footer = template[%r{<footer>.*?</footer>}m]
  abort "550CL-C: missing standalone model header or footer" unless header && footer
  header.sub!(%r{(<a class="nav-cta" href=")[^"]+}) { "#{Regexp.last_match(1)}#{WHATSAPP}" }

  title = "CFMOTO #{NAME} — qiymət və texniki göstəricilər"
  specs = SPECS.map do |group, rows|
    data = rows.map { |label, value| "<div><dt>#{label}</dt><dd>#{value}</dd></div>" }.join
    %(<article class="model-static-spec-group"><h3>#{group}</h3><dl>#{data}</dl></article>)
  end.join
  features = FEATURES.map do |asset, heading, description|
    <<~HTML
      <article class="model-feature-card">
        <div class="model-feature-image"><img src="/gallery/#{SLUG}-#{asset}.webp" alt="" width="800" height="600" loading="lazy" decoding="async"/></div>
        <div class="model-feature-copy"><h3>#{heading}</h3><p>#{description}</p></div>
      </article>
    HTML
  end.join
  colors = COLORS.map do |name, asset|
    %(<figure><img src="/gallery/#{SLUG}-#{asset}.webp" alt="CFMOTO #{NAME} — #{name}" width="800" height="500" loading="lazy" decoding="async"/><figcaption>#{name}</figcaption></figure>)
  end.join

  <<~HTML
    <!doctype html>
    <html lang="az">
    <head>
      <meta charSet="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>
      <title>#{title}</title><meta name="description" content="#{DESCRIPTION}"/>
      <link rel="canonical" href="#{MODEL_URL}"/><link rel="icon" href="/favicon.svg"/>
      <meta property="og:title" content="#{title}"/><meta property="og:description" content="#{DESCRIPTION}"/>
      <meta property="og:url" content="#{MODEL_URL}"/><meta property="og:type" content="website"/>
      <meta property="og:site_name" content="CFMOTO Azerbaijan"/><meta property="og:locale" content="az_AZ"/>
      <meta property="og:image" content="#{SOCIAL_IMAGE}"/><meta property="og:image:alt" content="CFMOTO #{NAME}"/>
      <meta name="twitter:card" content="summary_large_image"/><meta name="twitter:title" content="#{title}"/>
      <meta name="twitter:description" content="#{DESCRIPTION}"/><meta name="twitter:image" content="#{SOCIAL_IMAGE}"/>
      <meta name="twitter:image:alt" content="CFMOTO #{NAME}"/>
      <link rel="preload" as="image" href="#{PHOTO}" imagesrcset="#{MOBILE_PHOTO} 680w, #{PHOTO} 1280w" imagesizes="(max-width: 767px) 100vw, 60vw" fetchpriority="high"/>
      <link rel="stylesheet" href="/assets/index-CfmotoPolicyFixV10.css"/>
      <link rel="stylesheet" href="/assets/500sr-model-v1.css"/>
      <link rel="stylesheet" href="/assets/550cl-c-model-v1.css"/>
      <script type="application/ld+json">#{JSON.generate(schema)}</script>
    </head>
    <body class="antialiased"><main class="model-page" data-model="#{SLUG}">
      #{header}
      <section class="product-hero" id="icmal">
        <div class="product-copy">
          <div class="breadcrumb"><a href="/">Ana səhifə</a><span>/</span><a href="/motosiklet/">Motosikletlər</a><span>/</span><b>#{NAME}</b></div>
          <p class="eyebrow dark"><span></span> Motosiklet · Cruiser</p>
          <h1 class="product-title">#{NAME}</h1>
          <p class="product-summary">Klassik kruizer dizaynı, alçaq oturacaq və 526 cc-lik iki silindrli mühərrik.</p>
          <div class="product-price"><small>Nağd satış qiyməti · ƏDV daxil</small><strong>#{PRICE_LABEL}</strong></div>
          <p class="model-arrival">Tezliklə satışda</p>
          <div class="hero-actions"><a class="button primary" href="#{WHATSAPP}" target="_blank" rel="noreferrer">Məlumat al <span>↗︎</span></a><a class="button ghost" href="#rengler">Rənglərə bax</a></div>
        </div>
        <div class="product-image-wrap">
          <img class="model-color-image" src="#{PHOTO}" srcset="#{MOBILE_PHOTO} 680w, #{PHOTO} 1280w" sizes="(max-width: 767px) 100vw, 60vw" alt="CFMOTO #{NAME} — Teal Green" width="1280" height="860" fetchpriority="high"/>
        </div>
      </section>
      <section class="product-specs" aria-label="Əsas göstəricilər">
        <div><span>Mühərrik</span><strong>526 cc</strong></div><div><span>Maksimum güc</span><strong>39 kW</strong></div><div><span>Fırlanma anı</span><strong>51 Nm</strong></div><div><span>Oturacaq hündürlüyü</span><strong>710 mm</strong></div>
      </section>
      <nav class="model-subnav" aria-label="Model səhifəsi bölmələri"><strong>#{NAME}</strong><div><a href="#icmal">İcmal</a><a href="#xususiyyetler">Xüsusiyyətlər</a><a href="#texniki">Texniki göstəricilər</a><a href="#rengler">Rənglər</a></div><a class="model-subnav-cta" href="#{WHATSAPP}" target="_blank" rel="noreferrer">Məlumat al ↗︎</a></nav>
      <section class="model-overview section" id="xususiyyetler">
        <div class="section-head"><h2>Xüsusiyyətlər</h2></div>
        <div class="model-feature-grid feature-count-3">#{features}</div>
      </section>
      <section class="model-tech section" id="texniki">
        <div class="section-head"><h2>Texniki göstəricilər</h2></div>
        <div class="model-static-spec-grid">#{specs}</div>
        <p class="model-500sr-note">Göstəricilər <a href="#{OFFICIAL_URL}" target="_blank" rel="noreferrer">CFMOTO-nun rəsmi 550CL-C məlumatına</a> əsaslanır. Azərbaycan üzrə komplektasiyanı satış komandası ilə dəqiqləşdirin.</p>
      </section>
      <section class="model-gallery-section section" id="rengler">
        <div class="section-head"><h2>Rənglər</h2></div>
        <div class="model-color-gallery">#{colors}</div>
        <img class="model-road-photo" src="/gallery/#{SLUG}-road.webp" alt="CFMOTO #{NAME} yolda" width="1440" height="960" loading="lazy" decoding="async"/>
      </section>
      <section class="product-cta section">
        <div><p class="eyebrow"><span></span> CFMOTO Azerbaijan</p><h2>550CL-C-nin satışa çıxma vaxtını öyrənin</h2><p>Gəliş vaxtı və rənglər barədə satış komandamıza WhatsApp-da yazın.</p></div>
        <a class="button primary" href="#{WHATSAPP}" target="_blank" rel="noreferrer">WhatsApp-la əlaqə <span>↗︎</span></a>
      </section>
      #{footer}
      <div class="model-mobile-cta"><a href="#{WHATSAPP}" target="_blank" rel="noreferrer">Məlumat al ↗︎</a></div>
    </main></body></html>
  HTML
end

home_path = File.join(ROOT, "index.html")
template_path = File.join(ROOT, "model", "cforce-c6-pro", "index.html")
card = <<~HTML.delete("\n")
  <article class="model-card"><a href="#{MODEL_PATH}" class="model-visual" aria-label="#{NAME} modelinə bax"><img src="#{CARD}" alt="#{NAME} rəsmi model fotosu" loading="lazy" decoding="async" fetchpriority="low"/><span class="badge">Tezliklə</span><span class="model-type">Cruiser</span></a><div class="model-info"><div><h3>#{NAME}</h3><p>Motosiklet<!-- --> · <!-- -->526 cc</p></div><div class="model-price"><small>Qiymət</small><strong>#{PRICE_LABEL}</strong></div></div><a href="#{MODEL_PATH}" class="card-link">Modeli kəşf et <span>↗︎</span></a></article>
HTML
menu_item = <<~HTML.delete("\n")
  <a href="#{MODEL_PATH}" class="mega-model" role="menuitem"><div><img src="#{CARD}" alt="#{NAME} rəsmi foto" loading="lazy" decoding="async" fetchpriority="low"/><em>Tezliklə</em></div><span>Cruiser<!-- --> · <!-- -->526 cc</span><h3>#{NAME}</h3><p>#{PRICE_LABEL}<!-- --> <b>↗︎</b></p></a>
HTML

[home_path, *Dir.glob(File.join(ROOT, "model", "*", "index.html"))].each do |path|
  html = File.read(path, encoding: "UTF-8")
  anchor = %r{<a href="/model/450cl-c/" class="mega-model" role="menuitem">.*?</a>}m
  if html.match?(anchor)
    html = insert_before_model(html, %r{<a href="#{MODEL_PATH}" class="mega-model" role="menuitem">.*?</a>}m, anchor, menu_item, path)
    html.gsub!(%r{(<span>Motosiklet</span><small>)31((?:<!-- -->)? model</small>)}) { "#{$1}32#{$2}" }
  end
  if path == home_path
    html = insert_before_model(html, %r{<article class="model-card"><a href="#{MODEL_PATH}".*?</article>}m, %r{<article class="model-card"><a href="/model/450cl-c/".*?</article>}m, card, path)
    count = html.scan('class="model-card"').size
    html.gsub!(/\d+(<!-- -->)? aktual model/) { "#{count}#{Regexp.last_match(1)} aktual model" }
  end
  File.write(path, html, encoding: "UTF-8")
end

page_path = File.join(ROOT, "model", SLUG, "index.html")
FileUtils.mkdir_p(File.dirname(page_path))
File.write(page_path, model_page(File.read(template_path, encoding: "UTF-8")), encoding: "UTF-8")

bundle_paths = Dir.glob(File.join(ROOT, "assets", "ProductMegaMenu-*.js")).reject { |path| path.include?("Russian") }
bundle_paths.each do |path|
  menu = File.read(path, encoding: "UTF-8")
  anchor = /\{slug:`450cl-c`,[^{}]+\}/
  next unless menu.match?(anchor)

  record = "{slug:`#{SLUG}`,name:`#{NAME}`,type:`Motosiklet`,segment:`Cruiser`,engineClass:`526 cc`,price:#{PRICE},image:`#{PHOTO}`,officialPage:`#{OFFICIAL_URL}`,badge:`Tezliklə`,financeEligible:!1},"
  entry = /\{slug:`#{SLUG}`,[^{}]+\},/
  File.write(path, insert_before_model(menu, entry, anchor, record, path), encoding: "UTF-8")
end

puts "CFMOTO 550CL-C added to the motorcycle catalogue at #{PRICE_LABEL}"
