# frozen_string_literal: true

require "uri"

module DomainConfig
  SITE_ORIGIN = "https://cfmoto.az"
  GA4_MEASUREMENT_ID = "G-X0Y85BJ9ST"
  GOOGLE_TAG_MANAGER_ID = "GTM-W9877TBG"
  META_PIXEL_ID = "1395135232664282"
  INSTAGRAM_URL = "https://www.instagram.com/cfmoto_azerbaijan/"
  LEGACY_INSTAGRAM_URLS = %w[
    https://www.instagram.com/cfmoto_azerbaijan?igsi=MWR6ZnNhM2ltcHRtNQ%3D%3D&amp;utm_source=qr
    https://www.instagram.com/cfmoto_azerbaijan?igsi=MWR6ZnNhM2ltcHRtNQ%3D%3D&utm_source=qr
    https://www.instagram.com/cfmoto.az/
    https://www.instagram.com/cfmoto.az
  ].freeze
  PAGES_SITE_ORIGIN_PATTERN = %r{https?://(?:[a-z0-9-]+\.)?cfmoto-azerbaijan\.pages\.dev}i.freeze

  # These origins may occur in imported snapshots or older generated metadata.
  # apply_seo.rb normalizes them before anything is published.
  NON_CANONICAL_SITE_ORIGINS = %w[
    http://cfmoto.az
    http://cfmoto.com.az
    https://cfmoto.com.az
    http://www.cfmoto.com.az
    https://www.cfmoto.com.az
    http://www.cfmoto.az
    https://www.cfmoto.az
    http://cfmoto-azerbaijan.pages.dev
    https://cfmoto-azerbaijan.pages.dev
    http://cfmoto-azerbaijan.dvhqpbbkmw.chatgpt.site
    https://cfmoto-azerbaijan.dvhqpbbkmw.chatgpt.site
  ].freeze

  # Confirmed paths from the former cfmoto.az site. These must remain explicit:
  # a generic wildcard cannot safely translate aliases such as /nk800.
  LEGACY_PATH_REDIRECTS = {
    "/cfmoto" => "/",
    "/motosiklet" => "/motosiklet/",
    "/motosi%CC%87klet" => "/motosiklet/",
    "/motosi%CC%87klet/" => "/motosiklet/",
    "/kvadrosikl" => "/kvadrosikl/",
    "/buggy" => "/buggy/",
    # August Search Console still reports clicks to this former credit page.
    # Preserve both the original combining-dot spelling and its plain variant.
    "/qi%CC%87ym%C9%99t-hi%CC%87ss%C9%99vi%CC%87-%C3%B6d%C9%99ni%CC%87%C5%9F" => "/kredit/",
    "/qi%CC%87ym%C9%99t-hi%CC%87ss%C9%99vi%CC%87-%C3%B6d%C9%99ni%CC%87%C5%9F/" => "/kredit/",
    "/qiym%C9%99t-hiss%C9%99vi-%C3%B6d%C9%99ni%C5%9F" => "/kredit/",
    "/qiym%C9%99t-hiss%C9%99vi-%C3%B6d%C9%99ni%C5%9F/" => "/kredit/",
    "/cflitemodelleri" => "/#modeller",
    "/800mt-explore-1" => "/model/800mt-explore/",
    "/800mt-x-2" => "/model/800mt-x/",
    "/nk800" => "/model/800nk-advanced/",
    "/675sr-1" => "/model/675sr-r/",
    "/450clc-bobber" => "/model/450cl-c-bobber/",
    "/450clc" => "/model/450cl-c/",
    "/450srs" => "/model/450sr-s/",
    "/450sr-1" => "/model/450sr/",
    "/300nk-1" => "/model/300nk/",
    "/250sr" => "/model/250sr-fun/",
    "/150-sc-scoter" => "/model/150sc/",
    "/150-aura-scoter" => "/model/aura-150/",
    "/ez4" => "/model/zeeho-ez4/",
    "/papi%CC%87o-xo-125" => "/model/papio-xo/",
    "/papio-xo-125" => "/model/papio-xo/",
    "/1000mv" => "/model/cforce1000-mv/",
    "/cforce1000o-touring-1" => "/model/cforce1000-touring/",
    "/cforce850-touring" => "/model/cforce-850-touring/",
    "/cforce625-touring" => "/model/cforce625eps-touring/",
    "/cforce-520l" => "/model/cforce-520-l/",
    "/goes-400" => "/model/goes-terrox-400l/",
    "/cforce-110" => "/model/cforce-110-high/",
    "/1000xl" => "/model/uforce-1000-xl/",
    "/zforce-1000-sport" => "/model/zforce-1000-sport-r/",

    # URLs reported as 404 in Google Search Console on 25 August 2026.
    "/cflite-1" => "/#modeller",
    "/z10-2" => "/model/z10/",
    "/250-dual" => "/model/250dual/",
    "/cforce-450l-1" => "/model/cforce-c4/",
    "/300sr-s" => "/model/300sr/",
    "/d%C9%99bi%CC%87lq%C9%99" => "/#servis",
    "/450cl-c-my25" => "/model/450cl-c/",
    "/230dual" => "/model/cflite-230-dual/",
    "/150nk-abs" => "/model/125nk/",
    "/675sr" => "/model/675sr-r/",
    "/700cl-x-heritage" => "/model/700cl-x-sport/",
    "/150sc-scoter" => "/model/150sc/",
    "/650mt-1" => "/model/700mt/",
    "/shi%CC%87ma-ayaqqab%C4%B1-1" => "/#servis",
    "/650nk" => "/model/675nk/",
    "/muc-off-qoruma" => "/#servis",
    "/muc-off-ya%C4%9Flama" => "/#servis",
    "/800mt-touring" => "/model/800mt-explore/",
    "/muc-off-1" => "/#servis",
    "/1000-sport-r" => "/model/zforce-1000-sport-r/",

    # Normalized aliases protect against browsers/crawlers changing Unicode form.
    "/d%C9%99bilq%C9%99" => "/#servis",
    "/shima-ayaqqab%C4%B1-1" => "/#servis",
    "/muc-off-yaglama" => "/#servis"
  }.freeze

  def self.legacy_redirects(root, model_slugs)
    redirects = LEGACY_PATH_REDIRECTS.dup
    model_slugs.each { |slug| redirects["/#{slug}"] ||= "/model/#{slug}/" }

    redirects.to_a.each do |source, destination|
      next if source.end_with?("/")

      alternate = "#{source}/"
      next if alternate == destination.split(/[?#]/, 2).first
      next if File.file?(File.join(root, URI::DEFAULT_PARSER.unescape(alternate), "index.html"))

      redirects[alternate] ||= destination
    end
    redirects
  end
end
