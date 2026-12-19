import site from './content/site.json';

export const PAGES = ['index', 'about', 'services', 'projects', 'contact'];

const LABELS = {
  ar: {
    nav: { index: 'الرئيسية', about: 'من نحن', services: 'خدماتنا', projects: 'مشاريعنا', contact: 'تواصل معنا' },
    langLabel: 'EN', cta: 'تواصل معنا', scroll: 'مرّر للأسفل',
    more: 'اعرف المزيد', allServices: 'جميع الخدمات', allProjects: 'جميع المشاريع', viewProject: 'عرض',
    heroCard1: 'من الحفر إلى التسليم', heroCard2: 'إشراف هندسي يومي',
    built: 'من الهيكل إلى التشطيب', builtText: 'كل عنصر في موضعه الصحيح؛ نتابع التفاصيل بأنفسنا حتى يكتمل البناء.',
    introEyebrow: 'من نحن',
    bpEyebrow: 'منهجيتنا', bpTitle: 'من المخطط\nإلى المبنى.', bpText: 'كل مشروع يبدأ بمخطط دقيق، ويرتفع طابقاً بعد طابق وفق معايير مدروسة، حتى يقف المبنى كما صُمِّم تماماً.',
    bpSteps: ['المخطط', 'الأساسات', 'الهيكل', 'الاكتمال'],
    servicesEyebrow: 'خدماتنا', servicesTitle: 'فريق واحد\nلجميع مراحل مشروعك',
    projectsEyebrow: 'مشاريعنا', projectsTitle: 'أعمالنا على أرض الواقع', projectsLead: 'صور حقيقية من مواقع العمل. مرّر أو اسحب للتصفح.',
    showEyebrow: 'من مشاريعنا', showTitle: 'فيلا معاصرة\nبواجهة حجرية.', showText: 'كتل معمارية واضحة، وواجهات من الحجر الطبيعي بخطوط أفقية دقيقة، وفتحات عميقة تمنح المبنى حضوراً هادئاً وفخماً.', showBtn: 'استعرض الصور',
    ctaTitle: 'لنبنِ معاً\nمشروعك القادم.', ctaText: 'تواصل معنا اليوم لترتيب زيارة للموقع ومناقشة تفاصيل مشروعك.',
    aboutTitle: 'نبني بذكاء،\nوننفّذ بإتقان.', valuesEyebrow: 'قيمنا', valuesTitle: 'لماذا IQ؟',
    visionEyebrow: 'رؤيتنا',
    certEyebrow: 'الشهادات والاعتمادات', certTitle: 'وثائق رسمية\nتعكس التزامنا.', certLead: 'وثائق المؤسسة كما صدرت من الجهات المختصة. اضغط على أي وثيقة لعرضها بالحجم الكامل.',
    processEyebrow: 'مراحل العمل', processTitle: 'من أول حفرة إلى تسليم المفتاح',
    servicesPageTitle: 'خدمات متكاملة\nلمشروعك.', servicesPageLead: 'من الحفر والأساسات إلى الهيكل الإنشائي والتمديدات والعزل والتشطيب، بإشراف هندسي في كل مرحلة.',
    projectsPageTitle: 'مشاريع قائمة\nومنجزة.', projectsPageLead: 'لقطات حقيقية من مواقع العمل. اضغط على أي مشروع لعرضه بالحجم الكامل.',
    contactPageTitle: 'لنبنِ معاً\nمشروعك القادم.', contactPageLead: 'اتصل بنا أو راسلنا عبر واتساب، وسنرد عليك في أقرب وقت.',
    phone: 'الجوال', whatsapp: 'واتساب', email: 'البريد الإلكتروني', address: 'العنوان', branch: 'موقع الفرع',
    reviews: 'اطّلع على تقييماتنا في قوقل', openMap: 'افتح الموقع في الخرائط', socials: 'تابعنا',
    catEyebrow: 'كتالوج أعمالنا', catTitle: 'كل مرحلة\nموثّقة بالصور.', catLead: 'صور حقيقية من مواقعنا، مرتبة حسب مراحل التنفيذ. افتح أي كتالوج لتصفح صوره.', photos: 'صورة', openCat: 'افتح الكتالوج', viewPhotos: 'صور التنفيذ',
    featEyebrow: 'من أعمالنا', featTitle: 'أعمال تتحدث عن نفسها.', featLead: 'مختارات من أبرز أعمالنا المنفّذة، من الأساسات إلى الواجهات.', allCats: 'تصفّح جميع الكتالوجات',
    tipsEyebrow: 'إرشادات من الموقع', tipsTitle: 'تفاصيل صغيرة\nترفع جودة مبناك.', tipsLead: 'ممارسات نحرص عليها في كل مشروع، ونشاركها معك لتعرف ما يجب أن تسأل عنه.', wrong: 'خطأ', right: 'صحيح', prev: 'السابق', next: 'التالي',
    rights: 'جميع الحقوق محفوظة', close: 'إغلاق', drag: 'اسحب',
    filterAll: 'الكل', status: { ongoing: 'قيد التنفيذ', done: 'منجز', upcoming: 'قريباً' },
    statsEyebrow: 'أرقامنا', whyEyebrow: 'لماذا نحن',
    form: { title: 'أرسل إلينا تفاصيل مشروعك', name: 'الاسم', phone: 'رقم الجوال', type: 'نوع المشروع', msg: 'تفاصيل المشروع', send: 'إرسال',
      types: ['فيلا سكنية', 'عمارة', 'تشطيب', 'إشراف', 'أخرى'], note: 'سيفتح الإرسال تطبيق البريد لديك والرسالة جاهزة.',
      errName: 'يرجى كتابة الاسم', errPhone: 'يرجى كتابة رقم جوال صحيح', errMsg: 'يرجى كتابة تفاصيل مختصرة', ok: 'تم تجهيز الرسالة في تطبيق البريد؛ اضغط «إرسال» لإتمامها.' },
    marquee: ['تشييد', 'تشطيبات', 'سباكة وكهرباء', 'عوازل', 'إدارة مشاريع', 'حفر وإحلال'],
  },
  en: {
    nav: { index: 'Home', about: 'About', services: 'Services', projects: 'Projects', contact: 'Contact' },
    langLabel: 'ع', cta: 'Contact us', scroll: 'Scroll',
    more: 'Learn more', allServices: 'All services', allProjects: 'All projects', viewProject: 'View',
    heroCard1: 'From ground to keys', heroCard2: 'Daily engineering supervision',
    built: 'From structure to finish', builtText: 'Every piece goes exactly where it belongs. We follow every detail ourselves until the home is complete.',
    introEyebrow: 'About us',
    sphereEyebrow: 'How we work', sphereTitle: 'Every piece\nin its place.', sphereText: 'Thousands of pieces come together in every project. Our job is to put each one in the right place, at the right time.',
    servicesEyebrow: 'Services', servicesTitle: 'One team\nfor every stage',
    projectsEyebrow: 'Projects', projectsTitle: 'Our work on the ground', projectsLead: 'Real photos from our sites. Drag or scroll.',
    ctaTitle: "Let's build\nyour project.", ctaText: 'Talk to us today and we will arrange a site visit.',
    aboutTitle: 'Built smart.\nDelivered right.', valuesEyebrow: 'Our values', valuesTitle: 'Why IQ?',
    processEyebrow: 'How we work', processTitle: 'From the first dig to the keys',
    servicesPageTitle: 'Complete services\nfor your project.', servicesPageLead: 'From excavation and foundations to structure, MEP, insulation and finishing, with engineering supervision at every stage.',
    projectsPageTitle: 'Ongoing &\ncompleted projects.', projectsPageLead: 'Real photos from our sites. Tap any project to see it full size.',
    contactPageTitle: "Let's build\nyour project.", contactPageLead: 'Call us or message us on WhatsApp and we will get back to you quickly.',
    phone: 'Phone', whatsapp: 'WhatsApp', email: 'Email', address: 'Address',
    reviews: 'See our Google reviews', openMap: 'Open in Maps', socials: 'Follow us',
    catEyebrow: 'Work catalogue', catTitle: 'Every stage,\ndocumented.', catLead: 'Real photos from our sites, organised by construction stage. Open any catalogue to browse.', photos: 'photos', openCat: 'Open catalogue', viewPhotos: 'See the work photos',
    featEyebrow: 'Selected work', featTitle: 'Work that speaks for itself.', featLead: 'A selection of our finest executed work, from foundations to facades.', allCats: 'Browse all catalogues',
    tipsEyebrow: 'Notes from site', tipsTitle: 'Small details\nthat raise quality.', tipsLead: 'Things we care about on every project, shared so you know what to ask for.', wrong: 'Wrong', right: 'Right', prev: 'Previous', next: 'Next',
    bpEyebrow: 'Our method', bpTitle: 'From drawing\nto building.', bpText: 'Every project starts with a precise plan and rises floor by floor to considered standards, until the building stands exactly as designed.',
    bpSteps: ['Plan', 'Foundations', 'Structure', 'Complete'],
    showEyebrow: 'Featured project', showTitle: 'A contemporary villa\nin natural stone.', showText: 'Clear architectural volumes, natural stone facades with fine horizontal lines, and deep openings that give the building a calm, refined presence.', showBtn: 'View photos',
    visionEyebrow: 'Our vision',
    certEyebrow: 'Certificates', certTitle: 'Official documents\nthat reflect our commitment.', certLead: 'Company documents as issued by the competent authorities. Tap any document to view it full size.',
    branch: 'Branch location',
    rights: 'All rights reserved', close: 'Close', drag: 'Drag',
    filterAll: 'All', status: { ongoing: 'Ongoing', done: 'Completed', upcoming: 'Upcoming' },
    statsEyebrow: 'Our numbers', whyEyebrow: 'Why us',
    form: { title: 'Tell us about your project', name: 'Name', phone: 'Phone number', type: 'Project type', msg: 'Project details', send: 'Send',
      types: ['Villa', 'Building', 'Finishing', 'Supervision', 'Other'], note: 'Sending opens your email app with the message ready.',
      errName: 'Please enter your name', errPhone: 'Please enter a valid phone number', errMsg: 'Please add a few details', ok: 'Done! Your email app opened. Press send there.' },
    marquee: ['Construction', 'Finishing', 'Plumbing & Electrical', 'Insulation', 'Project Management', 'Excavation'],
  },
};

export function ctx(lang, page) {
  const isAr = lang === 'ar';
  const root = isAr ? './' : '../';
  const file = (p) => (p === 'index' ? 'index.html' : `${p}.html`);
  const has = (v) => typeof v === 'string' && v.trim().length > 0;
  const t = (o, k) => (o?.[`${k}_${lang}`] ?? '').toString().trim();
  const u = (path) => (has(path) && path.startsWith('/') ? root + path.slice(1) : path || '');
  const href = (p) => (isAr ? root : root + 'en/') + file(p);
  const otherHref = isAr ? root + 'en/' + file(page) : root + file(page);
  const c = site.contact;
  const waNum = (c.whatsapp || '').replace(/\D/g, '');
  const yt = (url) => {
    if (!has(url)) return '';
    const m = url.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
    return m ? m[1] : '';
  };
  return {
    lang, isAr, page, root, has, t, u, href, otherHref, site, L: LABELS[lang],
    waLink: waNum ? `https://wa.me/${waNum}` : '',
    waNum,
    telLink: has(c.phone) ? `tel:${c.phone.replace(/[^\d+]/g, '')}` : '',
    yt,
    pad2: (i) => String(i + 1).padStart(2, '0'),
    lines: (s) => (s || '').split('\n').map((x) => x.trim()).filter(Boolean),
    list: (obj, key = 'title') => Object.values(obj || {}).filter((x) => has(t(x, key)) || has(x.image)),
    cats: () => Object.entries(site.catalogs || {})
      .map(([id, g]) => ({ id, ...g, images: (g.images || []).filter(has).map(u) }))
      .filter((g) => has(t(g, 'title')) && g.images.length),
  };
}
