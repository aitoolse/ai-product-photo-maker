import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const HOW_TO_STEPS = [
  {
    number: '01.',
    title: 'Upload Your Product Photo',
    body: 'Drag and drop or select a clear JPG, PNG, or WebP photo of your product. The tool automatically optimizes large camera files to 1024px JPEG in your browser so uploads stay fast.',
  },
  {
    number: '02.',
    title: 'Pick a Scene & Aspect Ratio',
    body: 'Select Studio for clean catalog listings, Lifestyle for sunlit home context, Marble for luxury goods, or Nature for organic daylight. Choose 1:1, 4:5, or 16:9 to match your storefront.',
  },
  {
    number: '03.',
    title: 'Compare, Refine & Download',
    body: 'Inspect the Before / After slider to confirm your label text, logo, and natural colour remained intact, regenerate if needed, and download your listing-ready image file.',
  },
];

const PRO_TIPS = [
  {
    title: 'Start with even, soft daylight',
    body: 'Photograph your item near a window without harsh flash glare. Clean input lighting helps preserve authentic surface texture and true-to-life product colour.',
  },
  {
    title: 'Leave breathing room around edges',
    body: 'Keep the entire product inside the frame with space around all four sides. Cropped corners or overlapping hands cannot be cleanly placed onto new surfaces.',
  },
  {
    title: 'Match the aspect ratio to your marketplace',
    body: 'Use Square 1:1 for Amazon, eBay, and Shopify product grids; Portrait 4:5 for Instagram Shops, Etsy feeds, and mobile-first lookbooks; Landscape 16:9 for store banners.',
  },
  {
    title: 'Use short, specific scene cues',
    body: 'Adding a brief product name and subtle direction like "soft shadow on the right" keeps the backdrop grounded without distracting from the product itself.',
  },
];

const FEATURES = [
  {
    title: 'True Colour & Label Fidelity',
    body: 'Engineered specifically for product photography so packaging typography, brand marks, proportions, and natural hues stay faithful to the item you ship.',
  },
  {
    title: 'Four Focused Commercial Presets',
    body: 'Switch effortlessly between seamless Studio cycloramas, sunlit Lifestyle interiors, veined Marble surfaces, and dappled outdoor Nature settings.',
  },
  {
    title: 'Consistent Contact Shadows',
    body: 'Generates natural grounding shadows and ambient light wrap so products sit realistically on tabletops rather than looking cut-and-pasted.',
  },
  {
    title: 'Zero Studio Rental Overhead',
    body: 'Turn smartphone snapshots taken at a warehouse desk or kitchen table into cohesive, uniform catalog photos in seconds.',
  },
];

const FAQS = [
  {
    q: 'Will AI Product Photo Maker alter my product logo, label text, or true colour?',
    a: 'The generation prompt is structured to keep your uploaded product unchanged—preserving its exact silhouette, proportions, label lettering, materials, and natural colour—while replacing only the surrounding surface, background, and lighting. Always inspect the Before / After slider before publishing.',
  },
  {
    q: 'Which input image formats and file sizes are supported?',
    a: 'You can upload JPG, PNG, or WebP files up to 20 MB. Before sending to the server, your browser safely resizes the image to a maximum of 1024px and encodes a crisp JPEG on a clean white base so transparent PNGs render properly.',
  },
  {
    q: 'Which output aspect ratios can I export?',
    a: 'You can generate Square 1:1 (1024 × 1024), Portrait 4:5 (1024 × 1280), or Landscape 16:9 (1280 × 720) images suited for Amazon, Shopify, Etsy, social ads, and website hero banners.',
  },
  {
    q: 'Why does the tool focus on one product photo instead of text-to-image?',
    a: 'E-commerce buyers expect the exact item they receive. By conditioning strictly on your real product photo rather than inventing imaginary products from text, your store stays accurate and avoids customer returns.',
  },
  {
    q: 'What happens if generation fails or credentials are unavailable?',
    a: 'If the server cannot complete a request or environment credentials are missing, the workspace displays the exact error message returned by the server so you can diagnose or retry cleanly without placeholder results.',
  },
];

export function SeoContentSections() {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-16 pt-6 pb-8">
      {/* 1. Beginner-Friendly How-To */}
      <section aria-labelledby="howto-heading" className="border-t border-[#E6E2DA] pt-12">
        <div className="max-w-2xl mb-8">
          <h2
            id="howto-heading"
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1A1917] balance-text"
          >
            How to Make Studio Product Photos in 3 Steps
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#524E48]">
            No lighting kit, backdrop paper, or editing software required.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {HOW_TO_STEPS.map((step) => (
            <article
              key={step.number}
              className="bg-white border border-[#E6E2DA] rounded-2xl p-6 flex flex-col gap-2.5"
            >
              <span className="font-mono text-sm font-medium text-[#1F4E46] tabular-nums">
                {step.number}
              </span>
              <h3 className="font-display text-lg font-semibold text-[#1A1917]">
                {step.title}
              </h3>
              <p className="text-sm text-[#524E48] leading-relaxed">{step.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 2. Professional Tips */}
      <section aria-labelledby="tips-heading" className="border-t border-[#E6E2DA] pt-12">
        <div className="max-w-2xl mb-8">
          <h2
            id="tips-heading"
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1A1917] balance-text"
          >
            Pro Tips for Higher-Converting Marketplace Listings
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#524E48]">
            Simple shooting and framing habits that produce cleaner results for Amazon, Shopify, and Etsy stores.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {PRO_TIPS.map((tip) => (
            <article
              key={tip.title}
              className="bg-[#F5F3EE] border border-[#E6E2DA] rounded-2xl p-6"
            >
              <h3 className="font-display text-base font-semibold text-[#1A1917]">
                {tip.title}
              </h3>
              <p className="mt-2 text-sm text-[#524E48] leading-relaxed">{tip.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 3. Features & Benefits */}
      <section aria-labelledby="features-heading" className="border-t border-[#E6E2DA] pt-12">
        <div className="max-w-2xl mb-8">
          <h2
            id="features-heading"
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1A1917] balance-text"
          >
            Built for E-Commerce Accuracy and Speed
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#524E48]">
            Every preset is tuned for commercial catalog standards rather than generic artistic filters.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURES.map((feature) => (
            <article
              key={feature.title}
              className="bg-white border border-[#E6E2DA] rounded-2xl p-5"
            >
              <h3 className="font-display text-base font-semibold text-[#1A1917]">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm text-[#524E48] leading-relaxed">
                {feature.body}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* 4. FAQ */}
      <section aria-labelledby="faq-heading" className="border-t border-[#E6E2DA] pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4">
            <h2
              id="faq-heading"
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1A1917] balance-text"
            >
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#524E48] leading-relaxed">
              Everything sellers ask about product fidelity, formats, and marketplace readiness.
            </p>
          </div>

          <div className="lg:col-span-8 divide-y divide-[#E6E2DA] border-y border-[#E6E2DA] bg-white rounded-2xl px-5 sm:px-6">
            {FAQS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left py-1 focus-visible:outline-2 focus-visible:outline-[#1F4E46] rounded-sm"
                  >
                    <span className="font-display text-sm sm:text-base font-semibold text-[#1A1917]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#5C5852] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 text-sm text-[#524E48] leading-relaxed pr-6">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
