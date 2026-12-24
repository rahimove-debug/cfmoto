#!/usr/bin/env ruby
require "fileutils"
require "rbconfig"
require_relative "content_config"
require_relative "category_config"
require_relative "news_config"

ROOT = File.expand_path("..", __dir__)
DIST = File.join(ROOT, "dist")

directories = %w[assets gallery model models ru accessories aksesuar-konfiquratoru] + ContentConfig::SLUGS + CategoryConfig::SLUGS + [NewsConfig::ROOT_SLUG]
files = %w[
  index.html
  404.html
  _headers
  _redirects
  robots.txt
  llms.txt
  sitemap.xml
  favicon.svg
  apple-touch-icon.png
  site.webmanifest
  cfmoto-logo-black.png
  official-800mtx-hero.webp
  official-800mtx-hero-optimized-v1.webp
  official-800mtx-hero-mobile.jpg
]

accessory_cleanup = File.join(__dir__, "remove_accessory_integration.rb")
abort "Accessory integration cleanup failed" unless system(RbConfig.ruby, accessory_cleanup)

model_500sr = File.join(__dir__, "apply_500sr_model.rb")
abort "500SR model integration failed" unless system(RbConfig.ruby, model_500sr)

zeeho_ez4 = File.join(__dir__, "apply_zeeho_ez4.rb")
abort "ZEEHO EZ4 model integration failed" unless system(RbConfig.ruby, zeeho_ez4)

cforce_c6 = File.join(__dir__, "apply_cforce_c6.rb")
abort "CFORCE C6 PRO model integration failed" unless system(RbConfig.ruby, cforce_c6)

model_550cl_c = File.join(__dir__, "apply_550cl_c.rb")
abort "550CL-C model integration failed" unless system(RbConfig.ruby, model_550cl_c)

campaign_800mtx = File.join(__dir__, "apply_800mtx_campaign.rb")
abort "800MT-X campaign update failed" unless system(RbConfig.ruby, campaign_800mtx)

campaign_450clc = File.join(__dir__, "apply_450clc_campaign.rb")
abort "450CL-C campaign update failed" unless system(RbConfig.ruby, campaign_450clc)

confirmed_model_prices = File.join(__dir__, "apply_confirmed_model_prices.rb")
abort "Confirmed model price update failed" unless system(RbConfig.ruby, confirmed_model_prices)

nk450_price = File.join(__dir__, "apply_450nk_price.rb")
abort "450NK price update failed" unless system(RbConfig.ruby, nk450_price)

dual_prices = File.join(__dir__, "apply_250dual_prices.rb")
abort "250DUAL catalogue pricing failed" unless system(RbConfig.ruby, dual_prices, "--catalog")

cflite_250nk = File.join(__dir__, "apply_cflite_250nk.rb")
abort "CFLITE 250NK update failed" unless system(RbConfig.ruby, cflite_250nk)

updates = File.join(__dir__, "apply_site_updates.rb")
abort "Site updates failed" unless system(RbConfig.ruby, updates)

content = File.join(__dir__, "apply_content_pages.rb")
abort "SEO content generation failed" unless system(RbConfig.ruby, content)

categories = File.join(__dir__, "apply_category_pages.rb")
abort "Category page generation failed" unless system(RbConfig.ruby, categories)

seo = File.join(__dir__, "apply_seo.rb")
abort "SEO processing failed" unless system(RbConfig.ruby, seo)

analytics = File.join(__dir__, "apply_analytics.rb")
abort "Analytics processing failed" unless system(RbConfig.ruby, analytics)

russian = File.join(__dir__, "apply_russian.rb")
abort "Russian localization failed" unless system(RbConfig.ruby, russian)

# The Russian generator rebuilds localized model pages, so reapply the
# model-specific variant presentation to keep both rendered languages aligned.
abort "Localized CFLITE 250NK update failed" unless system(RbConfig.ruby, cflite_250nk)

typography = File.join(__dir__, "apply_typography.rb")
abort "Corporate typography processing failed" unless system(RbConfig.ruby, typography)

ux_accessibility = File.join(__dir__, "apply_ux_accessibility.rb")
abort "UX/accessibility processing failed" unless system(RbConfig.ruby, ux_accessibility)

offroad_accessory_images = File.join(__dir__, "apply_offroad_accessory_images.rb")
abort "Off-road accessory image processing failed" unless system(RbConfig.ruby, offroad_accessory_images)

audit = File.join(__dir__, "audit_seo.rb")
abort "SEO audit failed" unless system(RbConfig.ruby, audit)

russian_audit = File.join(__dir__, "audit_russian.rb")
abort "Russian localization audit failed" unless system(RbConfig.ruby, russian_audit)

accessory_integration = File.join(__dir__, "apply_accessory_integration.rb")
abort "Accessory integration failed" unless system(RbConfig.ruby, accessory_integration)

accessory_audit = File.join(__dir__, "audit_accessory_integration.rb")
abort "Accessory integration audit failed" unless system(RbConfig.ruby, accessory_audit)

offroad_accessory_image_audit = File.join(__dir__, "audit_offroad_accessory_images.rb")
abort "Off-road accessory image audit failed" unless system(RbConfig.ruby, offroad_accessory_image_audit)

news_integration = File.join(__dir__, "apply_news_integration.rb")
abort "News integration failed" unless system(RbConfig.ruby, news_integration)

semrush_seo_fixes = File.join(__dir__, "apply_semrush_seo_fixes.rb")
abort "Semrush structured-data fixes failed" unless system(RbConfig.ruby, semrush_seo_fixes)

product_structured_data = File.join(__dir__, "apply_product_structured_data_fixes.rb")
abort "Product structured-data fixes failed" unless system(RbConfig.ruby, product_structured_data)

product_structured_data_audit = File.join(__dir__, "audit_product_structured_data.rb")
abort "Product structured-data audit failed" unless system(RbConfig.ruby, product_structured_data_audit)

news_audit = File.join(__dir__, "audit_news_integration.rb")
abort "News integration audit failed" unless system(RbConfig.ruby, news_audit)

mobile_model_names = File.join(__dir__, "apply_mobile_model_names.rb")
abort "Mobile model-name processing failed" unless system(RbConfig.ruby, mobile_model_names)

mobile_model_names_audit = File.join(__dir__, "audit_mobile_model_names.rb")
abort "Mobile model-name audit failed" unless system(RbConfig.ruby, mobile_model_names_audit)

unified_navigation = File.join(__dir__, "apply_unified_navigation.rb")
abort "Unified navigation processing failed" unless system(RbConfig.ruby, unified_navigation)

unified_navigation_audit = File.join(__dir__, "audit_unified_navigation.rb")
abort "Unified navigation audit failed" unless system(RbConfig.ruby, unified_navigation_audit)

ux_accessibility_audit = File.join(__dir__, "audit_ux_accessibility.rb")
abort "UX/accessibility audit failed" unless system(RbConfig.ruby, ux_accessibility_audit)

model_image_fixes = File.join(__dir__, "apply_model_image_fixes.rb")
abort "Model image fixes failed" unless system(RbConfig.ruby, model_image_fixes)

model_image_audit = File.join(__dir__, "audit_model_images.rb")
abort "Model image audit failed" unless system(RbConfig.ruby, model_image_audit)

home_category_links_audit = File.join(__dir__, "audit_home_category_links.rb")
abort "Homepage category-link audit failed" unless system(RbConfig.ruby, home_category_links_audit)

confirmed_price_presentation = File.join(__dir__, "apply_confirmed_price_presentation.rb")
abort "Confirmed price presentation failed" unless system(RbConfig.ruby, confirmed_price_presentation)

suspension_calculator_audit = File.join(__dir__, "audit_suspension_calculator.mjs")
abort "Suspension calculator audit failed" unless system("node", suspension_calculator_audit, ROOT)

# All sitemap writers have finished. Apply explicit content dates only now so
# accessory/news generators cannot discard them, then audit before publishing.
sitemap_lastmod = File.join(__dir__, "apply_sitemap_lastmod.rb")
abort "Sitemap lastmod processing failed" unless system(RbConfig.ruby, sitemap_lastmod)

sitemap_lastmod_audit = File.join(__dir__, "audit_sitemap_lastmod.rb")
abort "Sitemap lastmod audit failed" unless system(RbConfig.ruby, sitemap_lastmod_audit)

# Validate the complete localized EZ4 integration only after structured data,
# redirects, accessory exclusions and sitemap dates have reached final form.
zeeho_ez4_audit = File.join(__dir__, "audit_zeeho_ez4.rb")
abort "ZEEHO EZ4 audit failed" unless system(RbConfig.ruby, zeeho_ez4_audit)

cforce_c6_audit = File.join(__dir__, "audit_cforce_c6.rb")
abort "CFORCE C6 PRO audit failed" unless system(RbConfig.ruby, cforce_c6_audit)

FileUtils.rm_rf(DIST)
FileUtils.mkdir_p(DIST)

directories.each do |directory|
  source = File.join(ROOT, directory)
  abort "Missing required directory: #{directory}" unless Dir.exist?(source)
  FileUtils.cp_r(source, DIST)
end

files.each do |file|
  source = File.join(ROOT, file)
  abort "Missing required file: #{file}" unless File.file?(source)
  FileUtils.cp(source, DIST)
end

html_count = Dir.glob(File.join(DIST, "**", "*.html")).size
accessory_html_count = Dir.glob(File.join(ROOT, "aksesuar-konfiquratoru", "**", "*.html")).size
expected_html_count = 2 + accessory_html_count + Dir.glob(File.join(ROOT, "model", "*", "index.html")).size + ContentConfig::SLUGS.size + CategoryConfig::SLUGS.size + Dir.glob(File.join(ROOT, "ru", "**", "index.html")).size
expected_html_count += NewsConfig.html_paths(ROOT).size
abort "Expected #{expected_html_count} HTML files in dist, found #{html_count}" unless html_count == expected_html_count

forbidden = %w[README.md .github cloudflare scripts]
leaked = forbidden.select { |path| File.exist?(File.join(DIST, path)) }
abort "Non-public files copied to dist: #{leaked.join(', ')}" unless leaked.empty?

puts "Cloudflare bundle ready: #{html_count} HTML files in dist/"

# Apply the authored sales changes to the deployment output. Keep the complete
# imported catalog in the source snapshot for category/SEO generation.
abort "November SR campaign failed" unless system("node", File.join(__dir__, "november_sr_campaign.mjs"))
abort "Sales improvements failed" unless system("node", File.join(__dir__, "apply_sales_improvements.mjs"))
abort "250DUAL variant pricing failed" unless system(RbConfig.ruby, dual_prices)

# Sales rendering refreshes finance markup from the catalogue. Reassert the
# two-variant hero and localized product schema in the actual deploy output.
abort "Published CFLITE 250NK update failed" unless system(RbConfig.ruby, cflite_250nk, DIST)
abort "Published CFLITE 250NK audit failed" unless system(RbConfig.ruby, File.join(__dir__, "audit_cflite_250nk.rb"), DIST)
model_hydration = File.join(__dir__, "apply_model_hydration.mjs")
abort "Model hydration rendering failed" unless system("node", model_hydration)
abort "Sales regression audit failed" unless system("node", File.join(__dir__, "audit_sales_improvements.mjs"))

# Confirm the preorder campaign, localized page and PreOrder structured data in
# the exact deployment tree after the catalogue rendering pass.
abort "Published CFORCE C6 PRO audit failed" unless system(RbConfig.ruby, cforce_c6_audit, DIST)

# Keep the imported configurator as the audited source; publish its resolved
# catalog in model-sized files only after all local price/image patches ran.
abort "Configurator improvements failed" unless system("node", File.join(__dir__, "apply_configurator_improvements.mjs"))
abort "Configurator regression audit failed" unless system("node", File.join(__dir__, "audit_configurator_improvements.mjs"))
abort "November SR campaign audit failed" unless system("node", File.join(__dir__, "audit_november_sr_campaign.mjs"))

confirmed_pricing_audit = File.join(__dir__, "audit_confirmed_pricing.rb")
abort "Confirmed pricing audit failed" unless system(RbConfig.ruby, confirmed_pricing_audit, DIST)

# Combine only the final homepage add-on stylesheets. The Vinext base/RSC CSS
# stays untouched, preserving hydration while removing nine blocking requests.
homepage_css_performance = File.join(__dir__, "apply_homepage_css_performance.rb")
abort "Homepage CSS performance processing failed" unless system(RbConfig.ruby, homepage_css_performance, DIST)

homepage_css_performance_audit = File.join(__dir__, "audit_homepage_css_performance.rb")
abort "Homepage CSS performance audit failed" unless system(RbConfig.ruby, homepage_css_performance_audit, DIST)

# Validate the files actually published, after every final-output transformation.
abort "Published Russian pages failed" unless system("node", File.join(__dir__, "apply_published_localization.mjs"), DIST)
abort "Published sitemap lastmod failed" unless system(RbConfig.ruby, sitemap_lastmod, File.join(DIST, "sitemap.xml"))
abort "Published sitemap audit failed" unless system(RbConfig.ruby, sitemap_lastmod_audit, File.join(DIST, "sitemap.xml"))
abort "Published metadata audit failed" unless system("node", File.join(__dir__, "apply_published_polish.mjs"), DIST)
abort "Published media audit failed" unless system("node", File.join(__dir__, "apply_published_media.mjs"), DIST)
abort "Published model hydration audit failed" unless system("node", model_hydration, "--audit")
abort "Published SEO audit failed" unless system("node", File.join(__dir__, "audit_published_seo.mjs"))

# Re-run against the exact deployment bundle after JavaScript fingerprinting
# and all final-output transformations.
abort "Published suspension calculator audit failed" unless system("node", suspension_calculator_audit, DIST)
