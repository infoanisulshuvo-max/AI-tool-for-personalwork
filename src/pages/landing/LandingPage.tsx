import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Briefcase,
  Check,
  ChevronDown,
  FileText,
  Film,
  Globe2,
  Megaphone,
  PenTool,
  Share2,
  ShieldCheck,
  TerminalSquare,
} from 'lucide-react';
import { useState } from 'react';
import { BrandLogo } from '../../components/common/BrandLogo';
import { AI_TOOLS_CATALOG } from '../../config/toolsCatalog';
import { useAuth } from '../../contexts/AuthContext';
import type { AppRoute } from '../../types';

interface LandingPageProps {
  onNavigate: (route: AppRoute, toolId?: string) => void;
}

const FAQS = [
  {
    q: 'Are there any subscription fees, plans, or AI credit limits?',
    a: 'No. Rajshahi AI 3rd Batch Content Writer provides open access to all 119+ tools, Video Studio, and Prompt Generator for every signed-in member with zero subscription tiers, paywalls, or internal credit counters.',
  },
  {
    q: 'Which languages does the AI content generator support?',
    a: 'Every tool supports English, Bengali (বাংলা), and Arabic (العربية), including proper right-to-left formatting for Arabic drafts and direct cross-language translation.',
  },
  {
    q: 'How does the SEO suite handle metrics and keyword suggestions?',
    a: 'Our SEO tools generate strategic titles, meta descriptions, schema markup, content briefs, and keyword clusters using Gemini AI. They clearly distinguish AI recommendations from live search volume or backlink metrics.',
  },
  {
    q: 'Can I edit, save, and export my generated documents?',
    a: 'Yes. Every output opens in an editable workspace where you can rewrite, expand, shorten, translate, save to your private cloud document library, and export as TXT, Markdown, PDF, or DOCX.',
  },
];

export function LandingPage({ onNavigate }: LandingPageProps) {
  const { user } = useAuth();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroImgError, setHeroImgError] = useState(false);
  const [showcaseImgError, setShowcaseImgError] = useState(false);

  const popularTools = AI_TOOLS_CATALOG.filter((t) => t.popular).slice(0, 6);

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Navigation — strict 3-zone contract */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur dark:border-slate-800/80 dark:bg-slate-950/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <BrandLogo compact onClick={() => onNavigate('landing')} />

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#features"
              className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#popular-tools"
              className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0"
            >
              AI Tools
            </a>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Contact
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(user ? 'dashboard' : 'login')}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user ? 'Open Dashboard' : 'Get Started'}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/30">
        <div className="mx-auto max-w-7xl px-6 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400 mb-4">
                Rajshahi AI 3rd Batch Content Writer · Create Smarter. Write Better. Grow with AI.
              </p>
              <h1
                className="font-display font-bold tracking-tight text-slate-900 dark:text-white leading-[1.1] mb-6"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)', textWrap: 'balance' }}
              >
                Your All-in-One AI Content Writing Platform
              </h1>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl mb-8">
                Create professional content, optimize SEO, generate marketing copy, and improve
                productivity with powerful AI tools across English, Bengali, and Arabic — with full
                access for every member.
              </p>

              <div className="flex flex-wrap items-center gap-4 mb-10">
                <button
                  type="button"
                  onClick={() => onNavigate(user ? 'dashboard' : 'register')}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(user ? 'tools-library' : 'login')}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Explore AI Tools
                </button>
              </div>

              <div className="grid grid-cols-3 gap-6 border-t border-slate-200 dark:border-slate-800 pt-6">
                <div>
                  <div className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                    119+
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Dedicated AI Tools
                  </div>
                </div>
                <div>
                  <div className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                    3
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Full Languages
                  </div>
                </div>
                <div>
                  <div className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                    4
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Export Formats
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col">
              <div className="relative flex-1 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 min-h-[340px]">
                {!heroImgError ? (
                  <img
                    src="/src/assets/images/hero_content_studio_1797487978063.jpg"
                    alt="Rajshahi AI 3rd Batch Content Writer modern editorial workspace"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-indigo-950 via-slate-900 to-blue-950 text-white">
                    <PenTool className="h-10 w-10 text-indigo-300 mb-3" />
                    <p className="font-display text-lg font-semibold">
                      Rajshahi AI Content Studio
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Interactive Dashboard Preview Panel */}
          <div className="mt-14 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4 mb-6">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Inside the Content Studio Workspace
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Unified sidebar navigation · Multilingual generation · Editable cloud documents
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(user ? 'dashboard' : 'login')}
                className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                {user ? 'Go to Workspace' : 'Sign in to launch'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-3 space-y-2 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 pb-4 md:pb-0 md:pr-4">
                {[
                  'AI Blog Post Generator',
                  'SEO Content Brief',
                  'Facebook Ads Copy',
                  'YouTube Script Studio',
                  'Prompt Engineer',
                  'AI Translator (EN / BN / AR)',
                ].map((label, idx) => (
                  <div
                    key={label}
                    className={`rounded-lg px-3 py-2 text-sm ${
                      idx === 0
                        ? 'bg-indigo-50 text-indigo-700 font-medium dark:bg-indigo-950/60 dark:text-indigo-300'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {label}
                  </div>
                ))}
              </div>
              <div className="md:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Input Brief
                  </div>
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 text-sm text-slate-700 dark:text-slate-300">
                    <p className="font-medium text-slate-900 dark:text-white mb-2">
                      Topic: Sustainable E-Commerce Growth for Local Brands
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Language: Bengali / English · Tone: Professional · Length: Medium
                    </p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Editable Output Preview
                  </div>
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 text-sm text-slate-700 dark:text-slate-300">
                    <p className="font-semibold text-slate-900 dark:text-white mb-1.5">
                      Building Trust-First Online Commerce in Regional Markets
                    </p>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      Regional digital brands thrive when product clarity, transparent pricing, and
                      consistent multilingual storytelling work together...
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities / Features Section */}
      <section id="features" className="mx-auto max-w-7xl px-6 py-20">
        <div className="max-w-2xl mb-12">
          <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-3">
            Six Specialized AI Suites in One Platform
          </h2>
          <p className="text-slate-600 dark:text-slate-300">
            Every workflow includes tailored prompts, multilingual generation, editable outputs, and
            instant export.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              num: '01',
              icon: PenTool,
              title: 'AI Writing Assistant',
              desc: '25 writing tools covering full blog posts, articles, rewrites, summaries, grammar checks, and landing page copy.',
            },
            {
              num: '02',
              icon: BarChart3,
              title: 'SEO Content Generator',
              desc: '20 SEO assistants for titles, meta descriptions, keyword clusters, briefs, JSON-LD schema, and E-E-A-T editing.',
            },
            {
              num: '03',
              icon: Share2,
              title: 'Social Media Content Creator',
              desc: '20 platform tools for Facebook, Instagram, LinkedIn, X, TikTok captions, Reels scripts, and content calendars.',
            },
            {
              num: '04',
              icon: Megaphone,
              title: 'Digital Marketing Assistant',
              desc: '20 conversion copy tools for Meta/Google ads, AIDA & PAS frameworks, sales funnels, emails, and buyer personas.',
            },
            {
              num: '05',
              icon: Film,
              title: 'AI Video Script Generator',
              desc: 'Dedicated Video Studio producing scene-by-scene scripts, camera directions, voiceovers, SFX, and AI video prompts.',
            },
            {
              num: '06',
              icon: Briefcase,
              title: 'Business & Productivity Tools',
              desc: '34 business and productivity tools including proposals, SWOT, resumes, translation, meeting summaries, and prompt engineering.',
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 transition-colors hover:border-indigo-300 dark:hover:border-indigo-700"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">{feat.num}</span>
                </div>
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-2">
                  {feat.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="border-y border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40"
      >
        <div className="mx-auto max-w-7xl px-6 py-20">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-3">
              How It Works
            </h2>
            <p className="text-slate-600 dark:text-slate-300">
              Move from brief to formatted, multilingual document in four straightforward steps.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { step: 'Step 1', title: 'Choose Your AI Tool', text: 'Select from 119+ writing, SEO, marketing, business, prompt, or video tools.' },
              { step: 'Step 2', title: 'Enter Your Information', text: 'Add your topic, keywords, target audience, language, and preferred tone.' },
              { step: 'Step 3', title: 'Generate and Edit Content', text: 'Review Gemini-powered output directly in the editor and refine with one click.' },
              { step: 'Step 4', title: 'Save or Download Your Content', text: 'Save to your cloud workspace or export cleanly to TXT, PDF, DOCX, or Markdown.' },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6"
              >
                <div className="font-mono text-xs font-medium text-indigo-600 dark:text-indigo-400 mb-2">
                  {item.step}
                </div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Popular AI Tools */}
      <section id="popular-tools" className="mx-auto max-w-7xl px-6 py-20">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-2">
              Popular AI Tools
            </h2>
            <p className="text-slate-600 dark:text-slate-300">
              Start right away with the most frequently used workflows across Rajshahi AI 3rd Batch.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(user ? 'tools-library' : 'login')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            View all 119+ tools
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {popularTools.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => onNavigate(user ? 'tool-studio' : 'login', tool.id)}
              className="group text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 transition-colors hover:border-indigo-400 dark:hover:border-indigo-600 cursor-pointer"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-2 capitalize">
                {tool.category} · Ready to use
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors mb-2">
                {tool.name}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {tool.shortDescription}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Why Choose Rajshahi AI */}
      <section className="border-y border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 aspect-[4/3]">
                {!showcaseImgError ? (
                  <img
                    src="/src/assets/images/brand_editorial_showcase_1797487978863.jpg"
                    alt="Editorial notebook and digital writing setup"
                    referrerPolicy="no-referrer"
                    onError={() => setShowcaseImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center p-8 text-slate-500">
                    <BookOpen className="h-10 w-10" />
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-4">
                Why Choose Rajshahi AI 3rd Batch Content Writer?
              </h2>
              <p className="text-slate-600 dark:text-slate-300 mb-8">
                Designed specifically for Rajshahi AI 3rd Batch learners, freelancers, digital
                marketers, entrepreneurs, and content teams who need reliable tools without paywalls.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { icon: ShieldCheck, label: 'Open Access — Zero Plans or Credit Counters' },
                  { icon: Globe2, label: 'Native English, Bengali, and Arabic Output' },
                  { icon: TerminalSquare, label: 'Dedicated Prompt Engineer & Video Studio' },
                  { icon: FileText, label: 'Cloud Document Library with DOCX & PDF Export' },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
                    >
                      <Icon className="h-5 w-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                      <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                        {item.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              <ul className="mt-6 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                {[
                  'Full tool suite unlocked immediately upon sign-in',
                  'Server-secured Gemini AI requests with clean error transparency',
                  'Built-in template library for recurring client and academic workflows',
                ].map((point) => (
                  <li key={point} className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="mx-auto max-w-4xl px-6 py-20">
        <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-center mb-10">
          Frequently Asked Questions
        </h2>
        <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="p-6">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-slate-200 dark:border-slate-800">
            <div className="md:col-span-5 space-y-3">
              <BrandLogo onClick={() => onNavigate('landing')} />
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md">
                Create Smarter. Write Better. Grow with AI. Built for the Rajshahi AI 3rd Batch
                community, digital marketers, writers, and creators.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Contact: info.anisulshuvo@gmail.com · Rajshahi, Bangladesh
              </p>
            </div>
            <div className="md:col-span-3 space-y-2 text-sm">
              <div className="font-semibold text-slate-900 dark:text-white">Platform</div>
              <div className="flex flex-col gap-2 text-slate-600 dark:text-slate-400 items-start">
                <button type="button" onClick={() => onNavigate(user ? 'dashboard' : 'login')} className="hover:text-indigo-600 cursor-pointer">
                  User Dashboard
                </button>
                <button type="button" onClick={() => onNavigate(user ? 'tools-library' : 'login')} className="hover:text-indigo-600 cursor-pointer">
                  AI Tools Library
                </button>
                <button type="button" onClick={() => onNavigate(user ? 'video-studio' : 'login')} className="hover:text-indigo-600 cursor-pointer">
                  Video Studio
                </button>
                <button type="button" onClick={() => onNavigate(user ? 'prompt-generator' : 'login')} className="hover:text-indigo-600 cursor-pointer">
                  Prompt Library
                </button>
              </div>
            </div>
            <div className="md:col-span-4 space-y-2 text-sm">
              <div className="font-semibold text-slate-900 dark:text-white">Company & Legal</div>
              <div className="flex flex-col gap-2 text-slate-600 dark:text-slate-400 items-start">
                <button type="button" onClick={() => onNavigate('about')} className="hover:text-indigo-600 cursor-pointer">
                  About Us
                </button>
                <button type="button" onClick={() => onNavigate('contact')} className="hover:text-indigo-600 cursor-pointer">
                  Contact Us
                </button>
                <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-indigo-600 cursor-pointer">
                  Privacy Policy
                </button>
                <button type="button" onClick={() => onNavigate('terms')} className="hover:text-indigo-600 cursor-pointer">
                  Terms & Conditions
                </button>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span>© {new Date().getFullYear()} Rajshahi AI 3rd Batch Content Writer. All rights reserved.</span>
            <span>English · বাংলা · العربية</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
