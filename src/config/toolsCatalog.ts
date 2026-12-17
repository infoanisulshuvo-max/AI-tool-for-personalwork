import type { AIToolDefinition, ToolCategory } from '../types';

export const CATEGORY_META: Record<
  ToolCategory,
  {
    label: string;
    route:
      | 'cat-writing'
      | 'cat-seo'
      | 'cat-social'
      | 'cat-marketing'
      | 'cat-business'
      | 'cat-productivity';
    summary: string;
  }
> = {
  writing: {
    label: 'AI Writing Tools',
    route: 'cat-writing',
    summary: 'Blog articles, headlines, product descriptions, rewriting, and website copy.',
  },
  seo: {
    label: 'SEO Tools',
    route: 'cat-seo',
    summary: 'Meta tags, keyword clusters, briefs, schema markup, and content optimization.',
  },
  social: {
    label: 'Social Media Tools',
    route: 'cat-social',
    summary: 'Platform-ready posts, hooks, calendars, carousels, and short-form scripts.',
  },
  marketing: {
    label: 'Digital Marketing',
    route: 'cat-marketing',
    summary: 'Ad copy, AIDA and PAS frameworks, funnels, emails, and audience personas.',
  },
  business: {
    label: 'Business Tools',
    route: 'cat-business',
    summary: 'Business plans, proposals, SWOT analysis, resumes, and executive documents.',
  },
  productivity: {
    label: 'Productivity Tools',
    route: 'cat-productivity',
    summary: 'Translation, research synthesis, meeting summaries, task plans, and study aids.',
  },
};

export const TONE_OPTIONS = [
  'Professional',
  'Conversational',
  'Persuasive',
  'Authoritative',
  'Friendly',
  'Academic',
  'Storytelling',
  'Direct & Concise',
];

type ToolSeed = [
  id: string,
  name: string,
  shortDescription: string,
  systemPrompt: string,
  opts?: Partial<AIToolDefinition>,
];

function buildCategoryTools(category: ToolCategory, items: ToolSeed[]): AIToolDefinition[] {
  return items.map(([id, name, shortDescription, systemPrompt, opts]) => ({
    id,
    name,
    category,
    shortDescription,
    systemPrompt,
    topicLabel: opts?.topicLabel || 'Topic or Core Subject',
    topicPlaceholder: opts?.topicPlaceholder || `Enter details for ${name}...`,
    showKeywords: opts?.showKeywords ?? (category === 'seo' || category === 'writing'),
    showAudience: opts?.showAudience ?? true,
    extraFields: opts?.extraFields,
    popular: opts?.popular,
    quickAccess: opts?.quickAccess,
    enabled: true,
  }));
}

const WRITING_TOOLS = buildCategoryTools('writing', [
  ['ai-blog-post-generator', 'AI Blog Post Generator', 'Draft structured blog posts with subheadings and takeaways.', 'Write a well-structured blog post with an engaging opening, clear H2/H3 sections, practical insights, and a closing takeaway.', { popular: true, quickAccess: true }],
  ['ai-article-writer', 'AI Article Writer', 'Create long-form editorial articles with clear structure.', 'Write an authoritative, well-organized editorial article with clear thesis framing and supporting sections.', { popular: true, quickAccess: true }],
  ['paragraph-generator', 'Paragraph Generator', 'Generate cohesive paragraphs for any point or section.', 'Write clear, cohesive paragraphs directly addressing the requested subject.'],
  ['blog-introduction-generator', 'Blog Introduction Generator', 'Craft opening hooks that draw readers into your post.', 'Write engaging blog introductions that hook the reader and preview the value of the article.'],
  ['blog-conclusion-generator', 'Blog Conclusion Generator', 'Summarize key insights with a memorable final thought.', 'Write strong blog conclusions that synthesize key points and provide a clear next step.'],
  ['product-description-generator', 'Product Description Generator', 'Turn product specs into benefit-driven descriptions.', 'Write clear e-commerce product descriptions highlighting customer benefits, use cases, and key features.', { popular: true }],
  ['content-rewriter', 'Content Rewriter', 'Refresh existing drafts with clear, original phrasing.', 'Rewrite the supplied text with fresh wording and smooth flow while preserving every factual point.', { topicLabel: 'Original Content to Rewrite' }],
  ['text-summarizer', 'Text Summarizer', 'Condense lengthy passages into crisp key points.', 'Summarize the source text into a concise overview followed by bulleted takeaways.', { topicLabel: 'Source Text to Summarize' }],
  ['grammar-checker', 'Grammar Checker', 'Correct grammar, punctuation, and sentence clarity.', 'Proofread and correct grammar, spelling, and punctuation errors, then briefly list key edits.', { topicLabel: 'Text to Check' }],
  ['sentence-expander', 'Sentence Expander', 'Expand brief lines into richer, detailed sentences.', 'Expand the given sentence or note into clear, descriptive prose.', { topicLabel: 'Sentence to Expand' }],
  ['sentence-shortener', 'Sentence Shortener', 'Tighten wordy sentences without losing meaning.', 'Condense the provided text into sharper, shorter sentences while preserving core meaning.', { topicLabel: 'Text to Shorten' }],
  ['headline-generator', 'Headline Generator', 'Create clear, engaging headlines for articles and pages.', 'Generate compelling, accurate headline variations tailored to the topic and audience.'],
  ['faq-generator', 'FAQ Generator', 'Build helpful question-and-answer sets for any offer.', 'Create realistic frequently asked questions paired with clear, concise answers.'],
  ['story-writer', 'Story Writer', 'Write engaging narrative stories with vivid pacing.', 'Write an original narrative story with clear setting, character motivation, and resolution.'],
  ['press-release-generator', 'Press Release Generator', 'Draft structured announcements with headline and dateline.', 'Write a formal press release with headline, subheadline, dateline, lead, quote placeholder, and boilerplate.'],
  ['professional-email-writer', 'Professional Email Writer', 'Compose polite, goal-oriented client and team emails.', 'Write a clear professional email with subject line, concise body, and courteous sign-off.', { quickAccess: true }],
  ['business-description-generator', 'Business Description Generator', 'Write company overviews for profiles and directories.', 'Write a credible business description highlighting services, mission, and customer value.'],
  ['content-improver', 'Content Improver', 'Polish readability, flow, and impact of existing drafts.', 'Improve the clarity, structure, and persuasiveness of the supplied content.', { topicLabel: 'Draft Content to Improve' }],
  ['ai-copywriter', 'AI Copywriter', 'Produce versatile conversion copy for campaigns.', 'Write clear, persuasive marketing copy aligned with the target audience and goal.'],
  ['website-content-generator', 'Website Content Generator', 'Draft multi-section page copy from hero to CTA.', 'Write structured website copy covering Hero, Core Value Propositions, Process, and CTA sections.'],
  ['about-us-content-generator', 'About Us Content Generator', 'Share your story, mission, and values clearly.', 'Write an authentic About Us narrative covering origin, mission, principles, and audience focus.'],
  ['website-landing-page-writer', 'Website Landing Page Writer', 'Build complete landing page wireframes and copy.', 'Write structured landing page copy covering Hero, Benefits, How It Works, FAQ, and Final CTA.'],
  ['product-review-writer', 'Product Review Writer', 'Create balanced reviews covering pros, cons, and verdict.', 'Write an objective product review with overview, standout features, limitations, and buyer verdict.'],
  ['article-outliner', 'Article Outliner', 'Plan logical H1/H2/H3 outlines with talking points.', 'Create a detailed H1/H2/H3 article outline with bulleted talking points for each section.'],
  ['paragraph-expander', 'Paragraph Expander', 'Develop short paragraphs with examples and clarity.', 'Expand the supplied paragraph with concrete details, examples, and smooth transitions.', { topicLabel: 'Paragraph to Expand' }],
]);

const SEO_TOOLS = buildCategoryTools('seo', [
  ['seo-title-generator', 'SEO Title Generator', 'Craft concise title tags under 60 characters.', 'Generate SEO title tag options (50-60 characters) with natural primary keyword placement.', { quickAccess: true }],
  ['meta-description-generator', 'Meta Description Generator', 'Write 140-155 character meta descriptions.', 'Generate concise meta description options (140-155 characters) summarizing page value clearly.', { quickAccess: true }],
  ['keyword-generator', 'Keyword Generator', 'Brainstorm AI-suggested seed and semantic keyword ideas.', 'Suggest structured Primary, Semantic, and Question keyword ideas. Note clearly that these are AI suggestions requiring live search tool verification.'],
  ['long-tail-keyword-generator', 'Long-Tail Keyword Generator', 'Discover specific 4+ word search phrase ideas.', 'Suggest long-tail keyword ideas grouped by informational and buyer intent without fabricating search volumes.'],
  ['search-intent-analyzer', 'Search Intent Analyzer', 'Classify query intent and ideal content formats.', 'Analyze likely search intent (informational, navigational, commercial, transactional) and recommend matching page structure.'],
  ['blog-outline-generator', 'Blog Outline Generator', 'Build search-friendly H1/H2/H3 blog outlines.', 'Create an SEO blog outline with logical headings, semantic subtopics, and an FAQ section.'],
  ['seo-content-brief-generator', 'SEO Content Brief Generator', 'Prepare writer briefs with structure and entities.', 'Create a complete SEO content brief with intent, target audience, heading outline, and meta suggestions.'],
  ['seo-friendly-url-generator', 'SEO-Friendly URL Generator', 'Convert titles into clean, readable URL slugs.', 'Generate short, lowercase, hyphenated URL slug options removing unnecessary stop words.'],
  ['schema-markup-generator', 'Schema Markup Generator', 'Create valid JSON-LD structured data snippets.', 'Generate clean Schema.org JSON-LD markup in a JSON block based on the chosen schema type.', { extraFields: [{ key: 'schemaType', label: 'Schema Type', placeholder: 'Article', type: 'select', options: ['Article', 'Product', 'LocalBusiness', 'Organization', 'HowTo', 'SoftwareApplication'] }] }],
  ['faq-schema-generator', 'FAQ Schema Generator', 'Output FAQ pairs alongside FAQPage JSON-LD.', 'Generate clear FAQ Q&A pairs and the matching FAQPage JSON-LD snippet.'],
  ['seo-content-optimizer', 'SEO Content Optimizer', 'Refine drafts for headings, flow, and keyword placement.', 'Review the draft for heading hierarchy, keyword flow, and clarity, then provide an improved version without inventing rank scores.', { topicLabel: 'Draft Content to Optimize' }],
  ['keyword-clustering-assistant', 'Keyword Clustering Assistant', 'Group raw keyword lists into pillar and cluster topics.', 'Cluster the provided keywords into Pillar Pages and Supporting Subtopics based on semantic intent.', { topicLabel: 'Keyword List or Topic' }],
  ['internal-linking-suggestions', 'Internal Linking Suggestions', 'Plan contextual anchor text and topic hubs.', 'Recommend internal linking structures, anchor text ideas, and hub-and-spoke connections.'],
  ['content-gap-analysis-assistant', 'Content Gap Analysis Assistant', 'Spot missing subtopics and unanswered reader questions.', 'Identify AI-suggested topical gaps and reader questions to address; note that live competitor crawl data requires an external SEO crawler.'],
  ['eeat-content-improvement-assistant', 'E-E-A-T Content Improvement Assistant', 'Strengthen experience, expertise, and trust cues.', 'Provide practical recommendations to strengthen E-E-A-T signals through firsthand insight, sourcing, and author clarity.'],
  ['image-alt-text-generator', 'Image Alt Text Generator', 'Write clear, accessible image alt descriptions.', 'Generate concise, descriptive image alt text options under 125 characters for accessibility and search context.'],
  ['seo-heading-generator', 'SEO Heading Generator', 'Generate structured H1, H2, and H3 heading sets.', 'Create a logical H1/H2/H3 heading hierarchy matching user search intent.'],
  ['featured-snippet-content-generator', 'Featured Snippet Content Generator', 'Format concise 45-word definitions, lists, and steps.', 'Write crisp, direct snippet-ready answers formatted as tight definitions, numbered steps, or structured lists.'],
  ['local-seo-content-generator', 'Local SEO Content Generator', 'Create city-specific service page copy.', 'Write authentic local SEO landing page copy tailored to the specified city or region.', { extraFields: [{ key: 'location', label: 'Target City / Region', placeholder: 'e.g., Rajshahi, Bangladesh' }] }],
  ['seo-audit-report-assistant', 'SEO Audit Report Assistant', 'Build qualitative on-page SEO checklists.', 'Generate an editorial on-page SEO audit checklist and action plan based on the supplied notes, noting AI-review vs live crawl scope.'],
]);

const SOCIAL_TOOLS = buildCategoryTools('social', [
  ['facebook-post-generator', 'Facebook Post Generator', 'Write engaging community and page posts.', 'Write engaging Facebook posts with a strong opener, readable breaks, question prompt, and hashtags.', { popular: true }],
  ['instagram-caption-generator', 'Instagram Caption Generator', 'Craft scroll-stopping captions and hashtag sets.', 'Write engaging Instagram captions with a strong first line, brief story, CTA, and relevant hashtags.', { popular: true, quickAccess: true }],
  ['linkedin-post-generator', 'LinkedIn Post Generator', 'Share crisp professional insights and takeaways.', 'Write professional LinkedIn posts with a clear insight hook, scannable spacing, and discussion question.'],
  ['twitter-x-post-generator', 'Twitter/X Post Generator', 'Write concise tweets and structured threads.', 'Write punchy Twitter/X posts or threads keeping every post cleanly under 280 characters.'],
  ['tiktok-caption-generator', 'TikTok Caption Generator', 'Create snappy captions and discovery tags.', 'Write short, curiosity-driven TikTok captions paired with niche discovery hashtags.'],
  ['tiktok-video-script-generator', 'TikTok Video Script Generator', 'Script fast-paced vertical videos with 3s hooks.', 'Write a 15-60s TikTok script with Hook (0-3s), Body Beats, Visual Cues, and CTA.'],
  ['youtube-title-generator', 'YouTube Title Generator', 'Generate crisp YouTube titles under 70 characters.', 'Generate clickable, honest YouTube video titles under 65-70 characters.'],
  ['youtube-description-generator', 'YouTube Description Generator', 'Write structured descriptions with chapter templates.', 'Write a structured YouTube description with strong opening summary, timestamp outline, and CTA placeholders.'],
  ['youtube-tags-generator', 'YouTube Tags Generator', 'Generate organized broad and niche video tags.', 'Generate categorized, comma-separated YouTube metadata tags aligned with viewer search intent.'],
  ['hashtag-generator', 'Hashtag Generator', 'Curate niche, community, and broad hashtags.', 'Generate balanced hashtag groups split by Niche, Community, and Broad reach.'],
  ['social-media-bio-generator', 'Social Media Bio Generator', 'Create clear, memorable profile bios.', 'Write concise social media bios stating who you help, what you offer, and a clear CTA.'],
  ['social-media-content-calendar', 'Social Media Content Calendar', 'Plan 7-day or 30-day multi-platform calendars.', 'Generate a structured Markdown table content calendar with Day, Pillar, Format, Hook, and CTA.'],
  ['social-media-post-ideas', 'Social Media Post Ideas', 'Brainstorm fresh post angles across formats.', 'Generate creative social media post ideas organized by Carousel, Short Video, Story, and Text Post.'],
  ['instagram-carousel-content', 'Instagram Carousel Content', 'Outline slide-by-slide educational carousel copy.', 'Write slide-by-slide Instagram carousel copy (Cover, Value Slides, Closing CTA) plus caption.'],
  ['facebook-ad-creative-ideas', 'Facebook Ad Creative Ideas', 'Brainstorm visual concepts and ad copy hooks.', 'Generate Facebook ad creative concepts detailing visual direction, text overlay, headline, and primary text.'],
  ['social-media-strategy-generator', 'Social Media Strategy Generator', 'Define content pillars, cadence, and growth focus.', 'Create an actionable social media strategy covering positioning, pillars, posting schedule, and engagement habits.'],
  ['youtube-shorts-script-generator', 'YouTube Shorts Script Generator', 'Script tight 30-55 second vertical Shorts.', 'Write a fast-paced YouTube Shorts script with immediate hook, concise beats, and strong ending.'],
  ['facebook-reels-script-generator', 'Facebook Reels Script Generator', 'Write shareable vertical Reels scripts.', 'Write an engaging Facebook Reels script with spoken lines, on-screen text cues, and share CTA.'],
  ['social-media-hook-generator', 'Social Media Hook Generator', 'Craft opening lines that stop the scroll.', 'Generate opening hooks categorized into Curiosity, Contrarian, Story, and Direct Benefit styles.'],
  ['social-media-cta-generator', 'Social Media CTA Generator', 'Write natural calls to action for engagement.', 'Generate natural social media CTA variations for saves, shares, comments, and clicks.'],
]);

const MARKETING_TOOLS = buildCategoryTools('marketing', [
  ['facebook-ads-copy-generator', 'Facebook Ads Copy Generator', 'Write Meta ad primary text, headlines, and CTAs.', 'Generate Meta ad copy packages with Primary Text, Headline, Description, and CTA recommendation.', { popular: true, quickAccess: true }],
  ['google-ads-copy-generator', 'Google Ads Copy Generator', 'Create RSA headlines (<=30 chars) and descriptions.', 'Generate Google Search Ad headlines (<=30 chars) and descriptions (<=90 chars) with character counts shown.'],
  ['youtube-ads-script-generator', 'YouTube Ads Script Generator', 'Script 5-second skip-proof YouTube video ads.', 'Write a YouTube video ad script with 5-second hook, problem/solution, proof, and CTA.'],
  ['tiktok-ads-copy-generator', 'TikTok Ads Copy Generator', 'Write native-style TikTok ad scripts and copy.', 'Write authentic TikTok In-Feed ad scripts and ad captions designed for high retention.'],
  ['marketing-campaign-generator', 'Marketing Campaign Generator', 'Plan cohesive multi-channel campaign rollouts.', 'Design a marketing campaign plan with theme, core messaging, channel mix, and rollout timeline.'],
  ['email-marketing-copywriter', 'Email Marketing Copywriter', 'Draft launch, nurture, and promo emails.', 'Write marketing emails complete with subject line options, preview text, body, and CTA.'],
  ['sales-copy-generator', 'Sales Copy Generator', 'Write persuasive, benefit-led offer copy.', 'Write persuasive sales copy addressing buyer objections, transformation, offer details, and CTA.'],
  ['landing-page-copy-generator', 'Landing Page Copy Generator', 'Create structured conversion page sections.', 'Write landing page copy organized into Hero, Pain/Solution, Benefits, FAQ, and Final CTA.'],
  ['call-to-action-generator', 'Call-to-Action Generator', 'Generate crisp button labels and micro-copy.', 'Generate action-oriented CTA button labels paired with reassuring micro-copy.'],
  ['aida-copywriting-generator', 'AIDA Copywriting Generator', 'Structure persuasion via Attention, Interest, Desire, Action.', 'Write marketing copy structured explicitly into Attention, Interest, Desire, and Action sections.'],
  ['pas-copywriting-generator', 'PAS Copywriting Generator', 'Apply Problem, Agitate, Solution copywriting.', 'Write empathetic marketing copy structured into Problem, Agitate, and Solution stages.'],
  ['marketing-strategy-generator', 'Marketing Strategy Generator', 'Map positioning, acquisition channels, and retention.', 'Build a practical digital marketing strategy covering ICP, channels, content engine, and retention.'],
  ['audience-persona-generator', 'Audience Persona Generator', 'Define ideal buyers, goals, and objections.', 'Create a detailed audience persona covering goals, frustrations, triggers, and buying objections.'],
  ['marketing-funnel-generator', 'Marketing Funnel Generator', 'Map awareness, consideration, and conversion stages.', 'Design a TOFU, MOFU, and BOFU marketing funnel with lead magnets and follow-up touchpoints.'],
  ['ugc-video-script-generator', 'UGC Video Script Generator', 'Script authentic creator-style product videos.', 'Write a conversational UGC creator script with delivery notes, demo beats, and CTA.'],
  ['product-advertisement-generator', 'Product Advertisement Generator', 'Produce multi-channel product ad angles.', 'Generate product ad copy variations tailored for social feeds, banners, and sponsored placements.'],
  ['marketing-email-subject-generator', 'Marketing Email Subject Generator', 'Craft high-open-rate subject lines and previews.', 'Generate email subject line variations across Curiosity, Benefit, and Direct angles with preview text.'],
  ['customer-engagement-generator', 'Customer Engagement Generator', 'Create retention messages and community prompts.', 'Write customer engagement and loyalty touchpoints that encourage repeat interaction.'],
  ['brand-voice-generator', 'Brand Voice Generator', 'Document tone pillars and vocabulary guidelines.', 'Create a Brand Voice Guide with voice pillars, dos and don’ts, and example rewrites.'],
  ['marketing-proposal-generator', 'Marketing Proposal Generator', 'Draft client marketing scopes and deliverables.', 'Write a client-ready marketing proposal with goals, strategy, deliverables, timeline, and next steps.'],
]);

const BUSINESS_TOOLS = buildCategoryTools('business', [
  ['business-name-generator', 'Business Name Generator', 'Generate brandable company name ideas.', 'Generate original business name options grouped by style with brief rationale.'],
  ['business-idea-generator', 'Business Idea Generator', 'Explore practical business models and niches.', 'Generate viable business ideas detailing target audience, value proposition, and revenue model.'],
  ['business-plan-generator', 'Business Plan Generator', 'Structure executive summaries, market, and milestones.', 'Write a structured business plan covering Executive Summary, Market, Revenue Model, and Milestones.'],
  ['business-proposal-generator', 'Business Proposal Generator', 'Write persuasive B2B proposals and scopes.', 'Write a formal B2B business proposal with overview, solution, deliverables, and timeline.'],
  ['business-email-writer', 'Professional Email Writer (Business)', 'Compose executive, vendor, and partner emails.', 'Write clear executive and business emails with crisp action items.'],
  ['resume-builder', 'Resume Builder', 'Create ATS-ready summaries and achievement bullets.', 'Write achievement-oriented resume sections including Summary, Experience bullets, and Core Skills.', { extraFields: [{ key: 'targetRole', label: 'Target Role', placeholder: 'e.g., Content Strategist' }, { key: 'experience', label: 'Experience Summary', placeholder: 'e.g., 3 years in SEO & digital marketing' }] }],
  ['cover-letter-generator', 'Cover Letter Generator', 'Tailor compelling job application cover letters.', 'Write a tailored cover letter connecting candidate strengths directly to role needs.'],
  ['job-description-generator', 'Job Description Generator', 'Write clear, inclusive hiring descriptions.', 'Write a structured job posting with Role Summary, Responsibilities, and Qualifications.'],
  ['meeting-agenda-generator', 'Meeting Agenda Generator', 'Build time-boxed agendas with clear outcomes.', 'Create a timed meeting agenda with objectives, topics, owners, and decision wrap-up.'],
  ['project-proposal-generator', 'Project Proposal Generator', 'Outline scope, milestones, resources, and risks.', 'Write a project proposal detailing objectives, deliverables, schedule, resources, and risk mitigation.'],
  ['swot-analysis-generator', 'SWOT Analysis Generator', 'Map Strengths, Weaknesses, Opportunities, Threats.', 'Create a structured SWOT analysis paired with practical strategic actions.'],
  ['customer-persona-generator', 'Customer Persona Generator', 'Profile target buyers and purchasing drivers.', 'Build a structured customer persona detailing background, pain points, and buying criteria.'],
  ['product-naming-generator', 'Product Naming Generator', 'Brainstorm memorable product names and taglines.', 'Generate distinct product names paired with concise taglines and positioning notes.'],
  ['company-profile-generator', 'Company Profile Generator', 'Draft formal company profiles for decks and brochures.', 'Write a polished company profile covering overview, mission, offerings, and contact CTA.'],
  ['business-strategy-generator', 'Business Strategy Generator', 'Define competitive positioning and 90-day focus.', 'Formulate a business strategy covering differentiation, growth levers, and 90-day execution priorities.'],
  ['business-slogan-generator', 'Business Slogan Generator', 'Create memorable taglines and brand slogans.', 'Generate concise, rhythmic slogans across functional, emotional, and aspirational angles.'],
  ['mission-and-vision-generator', 'Mission and Vision Generator', 'Articulate mission, vision, and core values.', 'Write clear Mission Statement, Vision Statement, and Core Values tailored to the business.'],
  ['business-report-generator', 'Business Report Generator', 'Compile structured executive and operations reports.', 'Write a formal business report with Executive Summary, Findings, Analysis, and Recommendations.'],
]);

const PRODUCTIVITY_TOOLS = buildCategoryTools('productivity', [
  ['ai-translator', 'AI Translator', 'Translate cleanly across English, Bengali, and Arabic.', 'Translate the input text naturally into the selected output language while preserving tone and formatting.', { quickAccess: true, topicLabel: 'Text to Translate', showAudience: false }],
  ['ai-research-assistant', 'AI Research Assistant', 'Synthesize complex subjects into structured briefs.', 'Provide a structured research synthesis with core concepts, perspectives, practical takeaways, and further questions.', { popular: true }],
  ['meeting-summary-generator', 'Meeting Summary Generator', 'Extract decisions and action items from notes.', 'Summarize meeting notes into Key Decisions, Action Items with Owners, and Open Questions.', { topicLabel: 'Meeting Notes' }],
  ['document-summarizer', 'Document Summarizer', 'Condense long documents into executive notes.', 'Summarize the supplied document into an Abstract, Section Summary, and Key Takeaways.', { topicLabel: 'Document Text' }],
  ['email-reply-generator', 'Email Reply Generator', 'Draft thoughtful responses to incoming emails.', 'Write a polite, clear email reply addressing every point from the received email.', { topicLabel: 'Incoming Email', extraFields: [{ key: 'replyGoal', label: 'Desired Outcome', placeholder: 'e.g., Confirm Tuesday meeting at 3 PM' }] }],
  ['quick-prompt-helper', 'Prompt Generator (Quick)', 'Craft structured prompts inside the tool workspace.', 'Generate a structured, reusable AI prompt with Role, Task, Constraints, and Format.'],
  ['note-generator', 'Note Generator', 'Organize messy ideas into clean structured notes.', 'Organize the input into clean bulleted study or work notes with clear headings.'],
  ['task-planner', 'Task Planner', 'Turn goals into prioritized daily or weekly tasks.', 'Break the goal into prioritized phases and concrete actionable checklist items.'],
  ['report-generator', 'Report Generator', 'Draft clear progress, academic, or status reports.', 'Generate a structured status report covering Overview, Highlights, Blockers, and Next Steps.'],
  ['study-assistant', 'Study Assistant', 'Break down concepts with analogies and review checks.', 'Explain the topic step-by-step using clear analogies, examples, and 3 quick review questions.'],
  ['grammar-and-spelling-checker', 'Grammar and Spelling Checker', 'Fix spelling and mechanics across drafts.', 'Correct all spelling, grammar, and punctuation issues and briefly list key fixes.', { topicLabel: 'Text to Check' }],
  ['text-formatter', 'Text Formatter', 'Format raw text into clean Markdown headings and lists.', 'Reformat the input text into clean Markdown headings, lists, and tables without altering meaning.', { topicLabel: 'Raw Text' }],
  ['professional-message-writer', 'Professional Message Writer', 'Write crisp Slack, Teams, or WhatsApp updates.', 'Write concise, polite workplace or client chat messages ready to send.'],
  ['presentation-outline-generator', 'Presentation Outline Generator', 'Outline slide decks with bullets and speaker cues.', 'Create a slide-by-slide outline specifying Slide Title, Slide Bullets, Visual Idea, and Speaker Notes.'],
  ['quiz-generator', 'Quiz Generator', 'Generate practice quizzes with an answer key.', 'Create a varied-difficulty quiz on the topic followed by a separated Answer Key with explanations.'],
  ['question-and-answer-generator', 'Question and Answer Generator', 'Create study Q&A sets and interview prep.', 'Generate comprehensive questions and accurate answers covering core principles and scenarios.'],
]);

export const AI_TOOLS_CATALOG: AIToolDefinition[] = [
  ...WRITING_TOOLS,
  ...SEO_TOOLS,
  ...SOCIAL_TOOLS,
  ...MARKETING_TOOLS,
  ...BUSINESS_TOOLS,
  ...PRODUCTIVITY_TOOLS,
];

export function findToolById(
  toolId: string,
  customTools: AIToolDefinition[] = [],
): AIToolDefinition | undefined {
  const override = customTools.find((t) => t.id === toolId);
  if (override) return override;
  return AI_TOOLS_CATALOG.find((t) => t.id === toolId);
}
