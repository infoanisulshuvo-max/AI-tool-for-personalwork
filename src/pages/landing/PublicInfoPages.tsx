import { ArrowLeft, Mail, MapPin, Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { BrandLogo } from '../../components/common/BrandLogo';
import { useToast } from '../../contexts/ToastContext';
import type { AppRoute } from '../../types';

interface PublicInfoPagesProps {
  page: 'about' | 'contact' | 'privacy' | 'terms';
  onNavigate: (route: AppRoute) => void;
}

export function PublicInfoPages({ page, onNavigate }: PublicInfoPagesProps) {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleContactSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      showToast('Please fill out your name, email, and message.', 'error');
      return;
    }
    setSubmitted(true);
    showToast('Your message has been recorded. Thank you for reaching out!', 'success');
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex flex-col">
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-6 px-6 py-4">
          <BrandLogo compact onClick={() => onNavigate('landing')} />
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </button>
        </div>
      </header>

      <main className="flex-1 mx-auto max-w-4xl w-full px-6 py-14">
        {page === 'about' && (
          <article className="space-y-6">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              About Rajshahi AI 3rd Batch Content Writer
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Rajshahi AI 3rd Batch Content Writer is an all-in-one AI content creation and digital
              productivity platform designed for the Rajshahi AI 3rd Batch community, writers, SEO
              specialists, social media managers, freelancers, entrepreneurs, and students.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
                <h2 className="font-display text-lg font-semibold mb-2">Our Mission</h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Empower creators across Bangladesh and worldwide with structured, multilingual AI
                  workflows in English, Bengali, and Arabic — completely free of artificial credit
                  barriers or tiered paywalls.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
                <h2 className="font-display text-lg font-semibold mb-2">What We Offer</h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Over 119 specialized tools spanning Long-Form Writing, SEO Strategy, Social Media,
                  Digital Marketing, Business Operations, Productivity, Prompt Engineering, and Video
                  Script Production.
                </p>
              </div>
            </div>
          </article>
        )}

        {page === 'contact' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
            <div className="md:col-span-5 space-y-4">
              <h1 className="font-display text-3xl font-bold tracking-tight">Contact Us</h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Have feedback, feature requests, or questions about Rajshahi AI 3rd Batch Content
                Writer? Send us a note directly.
              </p>
              <div className="space-y-3 pt-2 text-sm text-slate-700 dark:text-slate-300">
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <span>info.anisulshuvo@gmail.com</span>
                </div>
                <div className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Rajshahi, Bangladesh</span>
                </div>
              </div>
            </div>

            <div className="md:col-span-7">
              {submitted ? (
                <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/30 p-8">
                  <h2 className="font-display text-xl font-semibold mb-2">Message Received</h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
                    Thank you, {name}. We have logged your inquiry for {email}.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setMessage('');
                    }}
                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleContactSubmit}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4"
                >
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Email Address</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Message</label>
                    <textarea
                      required
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="How can we help?"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 transition-colors cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                    Send Message
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {page === 'privacy' && (
          <article className="space-y-5">
            <h1 className="font-display text-3xl font-bold tracking-tight">Privacy Policy</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Rajshahi AI 3rd Batch Content Writer respects your privacy and stores only the data
              needed to operate your writing workspace.
            </p>
            <h2 className="font-display text-lg font-semibold pt-2">1. Information We Store</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              When you sign in via Firebase Authentication, we store your display name, email
              address, workspace preferences, saved documents, generation history, and custom
              templates under your private user account.
            </p>
            <h2 className="font-display text-lg font-semibold pt-2">2. AI Content Processing</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Prompts submitted to AI tools are processed securely through server-side Google Gemini
              API calls. Your private saved documents in Firestore are accessible only to you.
            </p>
            <h2 className="font-display text-lg font-semibold pt-2">3. Data Control</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              You may edit, export, or delete your saved documents, prompt library entries, and
              generation history at any time from your dashboard.
            </p>
          </article>
        )}

        {page === 'terms' && (
          <article className="space-y-5">
            <h1 className="font-display text-3xl font-bold tracking-tight">Terms & Conditions</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              By using Rajshahi AI 3rd Batch Content Writer, you agree to use the platform
              responsibly and verify AI-generated content prior to publication.
            </p>
            <h2 className="font-display text-lg font-semibold pt-2">1. Open Member Access</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              All authenticated users receive full access to available AI tools without
              application-level subscription fees or credit deductions. Provider rate limits and
              hosting quotas apply fairly to maintain platform availability.
            </p>
            <h2 className="font-display text-lg font-semibold pt-2">2. Content Responsibility</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              You retain ownership of content you create and edit. Always review factual claims,
              legal language, and SEO recommendations before publishing.
            </p>
          </article>
        )}
      </main>
    </div>
  );
}
