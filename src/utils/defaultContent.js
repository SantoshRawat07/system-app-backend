// Default editable website content. Placeholder text only – no invented history, registration
// numbers or achievements. The admin replaces these with verified information.
const t = (ne, en) => ({ ne, en });

export const defaultContent = {
  brand: {
    nameNe: "आर्थिक विकास तथा रोजगार व्यवस्थापन प्रा. लि.",
    nameEn: "Aarthik Bikas Tatha Rojgar Byabasthapan Pvt. Ltd.",
    siteName: t("आर्थिक विकास तथा रोजगार व्यवस्थापन प्रा. लि.", "Aarthik Bikas Tatha Rojgar Byabasthapan Pvt. Ltd."),
    logo: '',
  },
  // Advertisement poster shown when the website opens.
  poster: {
    enabled: true,
    pages: [
      {
        title: t("अभियान अभियान अभियान", "Campaign! Campaign! Campaign!"),
        items: [
          t("आफ्नो घरमा उत्पादन भएको सामान दिने गरौँ।", "Let us supply what is produced in our own homes."),
          t("आफ्नो घरमा आवश्यक पर्ने सामान लिने गरौँ।", "Let us take the goods our homes need."),
          t("आफ्नो जिल्लामा उत्पादन भएको सामान दिने गरौँ।", "Let us supply what is produced in our own district."),
          t("आफ्नो जिल्लामा आवश्यक पर्ने सामान लिने गरौँ।", "Let us take the goods our district needs."),
          t("आफ्नो समाजमा उत्पादन भएको वस्तु आफ्नै समाजमा खपत गरौँ।", "Let us consume within our community what our community produces."),
          t("आफ्नो समाजमा आवश्यक पर्ने सामान आफैँ उत्पादन गरौँ।", "Let us produce for ourselves what our community needs."),
          t("आफूलाई चाहिएको सामान किन्दा बिचौलियाले खाने नाफा आफैँ खाने गरौँ।", "When we buy what we need, let us keep the middleman's profit ourselves."),
          t("आफूसँग उत्पादन भएको सामान बेच्दा पनि बिचौलियाले खाने नाफा आफैँ खाने गरौँ।", "When we sell what we produce, let us keep the middleman's profit ourselves too."),
          t("पैसा भनेको साधन हो, पैसा आउने बाटो खुला गरौँ। पैसा भनेको साधन हो, पैसा जाने बाटो बन्द गरौँ।", "Money is a means: let us open the ways it comes in. Money is a means: let us close the ways it drains out."),
          t("पैसा भनेको आशा र भरोसा हो, हुनेले समाजमा लगानी गरौँ।", "Money is hope and trust: those who have it, let us invest in the community."),
          t("पैसा भनेको आशा र भरोसा हो, नहुनेले समाजमा मेहनत गरौँ।", "Money is hope and trust: those who do not, let us work hard in the community."),
          t("समस्या त सबैलाई पर्छ, समस्यामा परेकालाई समाजले माया गरौँ।", "Everyone faces problems: as a community, let us care for those in difficulty."),
          t("समस्या त सबैलाई पर्छ, समस्याको समाधान समाजले नै गरौँ।", "Everyone faces problems: let the community itself solve them."),
          t("समाजलाई समृद्ध बनाउने गरेर रमाउने गरौँ।", "Let us find joy in making our community prosper."),
          t("ठगेर होइन, सहयोग गरेर पैसा कमाउने गरौँ।", "Let us earn money by helping, not by cheating."),
        ],
        note: t("", ""),
      },
      {
        title: t("आउनुहोस्, आउनुहोस्!", "Come and join us!"),
        items: [
          t("हामीसँग व्यापार किन्नुहोस्। तपाईंले किनेको व्यापार हामी गरिदिनेछौँ र नाफा तपाईंलाई दिनेछौँ।", "Buy a business with us. We will run the business you buy and give you the profit."),
          t("हामीसँग मिलेर व्यापार गर्नुहोस्। लगानी धेरै होस् या थोरै, ठूलो होस् या सानो, आफैँ व्यापारी बन्नुहोस्।", "Do business together with us. Whether your investment is large or small, become a trader yourself."),
          t("आफूलाई आवश्यक सामान किन्दा वा आफूसँग उत्पादन भएको सामान बेच्दा केही नाफा आफैँ लिनुहोस्।", "When you buy the goods you need, or sell the goods you produce, keep some of the profit yourself."),
          t("हामीसँग मिलेर काम गर्दा अनावश्यक वा फाल्तु खर्च भनेको के हो, र त्यही खर्च सदुपयोग गर्दा कति फाइदा हुन्छ भन्ने बुझ्ने मौका पाउनुहोस्।", "Work with us and learn what counts as needless spending, and how much you can gain by putting that money to good use."),
          t("फाल्तु खर्च नगरौँ, थोरै बचत गरेर सदुपयोग गरौँ र भविष्य सुनिश्चित गरौँ।", "Let us stop wasteful spending, save a little, use it well and secure our future."),
          t("हामीसँग मिलेर हाम्रो सिस्टमलाई मात्र फलो गर्नुहोस्, र फलो गरेबापत पनि नाफा लिनुहोस्।", "Join us and simply follow our system, and earn a profit for following it."),
        ],
        note: t("नाफा व्यवसायको नतिजामा भर पर्छ। सर्तहरू लागू हुन्छन्।", "Profit depends on business results. Terms apply."),
      },
    ],
    next: t("अर्को पृष्ठ", "Next page"),
    button: t("वेबसाइट हेर्नुहोस्", "View the website"),
  },
  nav: {
    home: t('गृहपृष्ठ', 'Home'),
    about: t('हाम्रो कम्पनी', 'About Company'),
    services: t('हाम्रा सेवाहरू', 'Our Services'),
    values: t('हाम्रा मूल्य तथा मान्यताहरू', 'Our Values'),
    members: t('हाम्रा सदस्यहरू', 'Our Members'),
    contact: t('सम्पर्क गर्नुहोस्', 'Contact Us'),
  },
  hero: {
    title: t("आर्थिक विकास तथा रोजगार व्यवस्थापन प्रा. लि. मा तपाईंलाई हार्दिक स्वागत छ।", "Welcome to Aarthik Bikas Tatha Rojgar Byabasthapan Pvt. Ltd."),
    subtitle: t('गुणस्तरीय सेवा, पारदर्शिता र विश्वासका साथ समुदायसँग जोडिँदै।', 'Building trusted relationships through quality service, transparency, and community engagement.'),
    intro: t("आर्थिक विकास तथा रोजगार व्यवस्थापन प्रा. लि. ग्राहक तथा सदस्यहरूसँग विश्वासिलो सम्बन्ध निर्माण गर्न समर्पित छ।", "Aarthik Bikas Tatha Rojgar Byabasthapan Pvt. Ltd. is dedicated to building dependable relationships with its customers and members."),
    image: '',
    primaryCta: t('हाम्रा सेवाहरू हेर्नुहोस्', 'Explore Our Services'),
    secondaryCta: t('सम्पर्क गर्नुहोस्', 'Contact Us'),
  },
  about: {
    title: t('हाम्रो कम्पनीको बारेमा', 'About Our Company'),
    intro: t("आर्थिक विकास तथा रोजगार व्यवस्थापनले सम्पत्तिको सही सदुपयोग, बुझेर गरिने लगानी र रोजगारी सिर्जनामा जोड दिन्छ।", "Economic development and employment management is about using what you own wisely, investing with understanding, and creating employment."),
    background: t("आर्थिक विकास भनेको पैसा चिनौँ, सम्पत्ति चिनौँ, भएको सम्पत्तिलाई चलायमान बनाऔँ। आफ्नो सम्पत्तिलाई सही ठाउँमा सदुपयोग गरी अनावश्यक पैसा खर्च नगरौँ। हामीले लगानी गरेको ठाउँबाट तत्काल होस् वा भविष्यमा, फाइदा छ कि छैन बुझौँ। आफूसँग भएको सम्पत्ति प्रयोग गरेर पनि नपुग्ने भए रोजगारीको सिर्जना गरौँ, रोजगारी बनौँ, व्यापारी बनौँ, उत्पादन गर्ने व्यवसायी बनौँ।\n\nतर आफूसँग भएको सम्पत्तिको दास बनेर, सम्पत्ति गलत ठाउँमा लगानी गरेर, अनावश्यक खर्च गरेर, व्यापार व्यवसाय नगरेर, खेतबारी बाँझो राखेर अर्काको नोकरी गर्ने, परिवार छोडेर, देशै छोडेर विदेश जाने काम नगरौँ।\n\nनेपालमा केही गर्न सकिँदैन, व्यापार व्यवसाय गरे घाटा हुन्छ भन्नेहरूका लागि: कहिल्यै घाटा नहुने गरी काम गर्नुपर्छ, र त्यो सकिन्छ।", "Economic development means understanding money and understanding assets, and putting the assets we have to work. Let us use what we own in the right place and not spend money needlessly. Let us understand whether the places we invest in will benefit us, now or in the future. If what we have is still not enough, let us create employment, be employed, become traders, and become entrepreneurs who produce.\n\nLet us not become slaves to what we own: investing it in the wrong place, spending needlessly, doing no trade or business, leaving fields uncultivated to work for others, and leaving our families and even our country to go abroad.\n\nTo those who say nothing can be done in Nepal, or that business only brings loss: we must work in a way that avoids loss, and it can be done."),
    mission: t('गुणस्तरीय सेवा र पारदर्शी व्यवहारमार्फत ग्राहक तथा समुदायलाई विश्वसनीय सेवा उपलब्ध गराउने।', 'To provide reliable service to customers and the community through quality and transparent practices.'),
    vision: t('समुदायले भरोसा गर्ने विश्वासिलो संस्था बन्ने।', 'To be an organisation the community trusts.'),
    objectives: [
      t('कृषकले उत्पादन गरेको सामान वा कृषकलाई उत्पादन गर्न लगाइएको सामान कृषि योग्य छ कि छैन हेरी, योग्य सामानको उचित मूल्यमा बजार व्यवस्थापन गर्ने।', 'Assess whether goods produced by farmers, or produced by farmers at our request, are of suitable agricultural standard, and arrange a market at a fair price for those that qualify.'),
      t('माछा मासु उत्पादनका लागि पशुपन्छी पालन, माछा पालन जस्ता फर्महरू सञ्चालन गर्ने, गराउने वा फर्मवाला कृषकहरूसँग साझेदारी सम्झौता गरेर सामानको बजार व्यवस्थापन गर्ने।', 'Operate, or help operate, livestock, poultry and fish farms for meat and fish production, or sign partnership agreements with farm-owning farmers and manage the market for their goods.'),
      t('कृषकलाई आवश्यक पर्ने तर कृषकले उत्पादन गर्न नसक्ने वस्तु वा सामान होलसेलर, डिलर र उत्पादक कम्पनीहरूबाट ल्याई कृषक सहित अन्य उपभोक्ताहरूलाई सहज मूल्यमा सहज रूपले उपलब्ध गराउने।', 'Source goods that farmers need but cannot produce from wholesalers, dealers and manufacturers, and make them easily available at affordable prices to farmers and other consumers.'),
      t('कृषकले उत्पादन गरेका वस्तु जस्तै घिउ, मह, अलैंची, लसुन, प्याज, बेसार, टिमुर, दाल, चामल, तेल लगायत अन्य फलफूल र जडीबुटी राष्ट्रिय तथा अन्तर्राष्ट्रिय बजारमा किनबेच गर्ने, गराउने।', 'Trade, and facilitate trade in, farm products such as ghee, honey, cardamom, garlic, onion, turmeric, timur (Sichuan pepper), pulses, rice, oil, fruits and herbs in national and international markets.'),
      t('शेयर मार्फत मात्र नभई आपसी सहमतिमा वा कुनै एग्रिमेन्ट गरेर कुनै व्यक्ति वा सङ्घ संस्थासँग व्यापार साझेदारी गर्न, गराउन सक्ने।', 'Form business partnerships with individuals or organisations not only through shares, but also by mutual consent or written agreement.'),
    ],
    commitment: t('हामी हरेक ग्राहकलाई सम्मान, इमानदारी र जिम्मेवारीका साथ सेवा दिन प्रतिबद्ध छौं।', 'We are committed to serving every customer with respect, integrity and responsibility.'),
    image: '',
    labels: {
      mission: t('हाम्रो लक्ष्य', 'Our Mission'),
      vision: t('हाम्रो दृष्टिकोण', 'Our Vision'),
      background: t("आर्थिक विकास तथा रोजगार व्यवस्थापन भनेको के हो र यसले के काम गर्छ?", "What is Economic Development and Employment Management, and what does it do?"),
      objectives: t('कम्पनीका उद्देश्यहरू', 'Company Objectives'),
      commitment: t('ग्राहकप्रतिको प्रतिबद्धता', 'Our Commitment to Customers'),
    },
  },
  valuesSection: { title: t('हाम्रा मूल्य तथा मान्यताहरू', 'Our Core Values'), subtitle: t('हाम्रा हरेक कार्यको आधार', 'The foundation of everything we do') },
  values: [
    { key: 'trust', icon: 'ShieldCheck', title: t('विश्वास', 'Trust'), description: t('ग्राहक र समुदायको भरोसा हाम्रो सबैभन्दा ठूलो सम्पत्ति हो।', 'The confidence of our customers and community is our greatest asset.') },
    { key: 'transparency', icon: 'Eye', title: t('पारदर्शिता', 'Transparency'), description: t('हामी स्पष्ट र खुला रूपमा काम गर्छौं।', 'We operate openly and communicate clearly.') },
    { key: 'quality', icon: 'Award', title: t('गुणस्तर', 'Quality'), description: t('हरेक सेवामा उच्च गुणस्तर कायम राख्छौं।', 'We uphold high standards in every service.') },
    { key: 'integrity', icon: 'Scale', title: t('इमानदारी', 'Integrity'), description: t('इमानदार व्यवहार हाम्रो पहिचान हो।', 'Honest conduct defines who we are.') },
    { key: 'responsibility', icon: 'HandHeart', title: t('जिम्मेवारी', 'Responsibility'), description: t('हामी आफ्ना कार्य र प्रतिबद्धताप्रति जिम्मेवार छौं।', 'We take ownership of our actions and commitments.') },
    { key: 'satisfaction', icon: 'Smile', title: t('ग्राहक सन्तुष्टि', 'Customer Satisfaction'), description: t('ग्राहकको सन्तुष्टि हाम्रो सफलताको मापदण्ड हो।', 'Customer satisfaction is how we measure success.') },
  ],
  servicesSection: { title: t('हाम्रा सेवाहरू', 'Our Services'), subtitle: t('हामीले उपलब्ध गराउने सेवाहरू', 'What we offer'), learnMore: t('थप जान्नुहोस्', 'Learn More') },
  membersSection: { title: t('हाम्रो टोली', 'Our Team Members'), subtitle: t('हाम्रा समर्पित सदस्यहरू', 'The people behind our service'), empty: t('सदस्यहरू चाँडै थपिनेछन्।', 'Team members will be listed soon.') },
  contact: {
    title: t('हामीसँग सम्पर्क गर्नुहोस्', 'Contact Us'),
    subtitle: t('कुनै प्रश्न वा सुझाव छ? हामीलाई सन्देश पठाउनुहोस्।', 'Have a question or suggestion? Send us a message.'),
    address: t('ठेगाना यहाँ थप्नुहोस् (एडमिनबाट सम्पादन गर्न मिल्छ)', 'Add address here (editable from admin)'),
    phone: '',
    email: '',
    hours: t('', ''),
    mapEmbedUrl: '',
  },
  social: { facebook: '', instagram: '', youtube: '', twitter: '', tiktok: '', whatsapp: '' },
  footer: {
    description: t('गुणस्तरीय सेवा, पारदर्शिता र विश्वासका साथ समुदायसँग जोडिँदै।', 'Building trusted relationships through quality service, transparency, and community engagement.'),
    copyright: t('सर्वाधिकार सुरक्षित।', 'All rights reserved.'),
    privacyContent: t('गोपनीयता नीति: हामीले संकलन गरेको व्यक्तिगत जानकारी केवल सेवा प्रदान गर्ने उद्देश्यले प्रयोग गरिन्छ। (एडमिनले यो पाठ अद्यावधिक गर्नुपर्छ।)', 'Privacy Policy: Personal information we collect is used only to provide our services. (The admin should update this text.)'),
    termsContent: t('सर्तहरू: यो वेबसाइट प्रयोग गर्दा तपाईंले हाम्रा सर्तहरू स्वीकार गर्नुभएको मानिनेछ। (एडमिनले यो पाठ अद्यावधिक गर्नुपर्छ।)', 'Terms: By using this website you agree to our terms. (The admin should update this text.)'),
  },
};

export const defaultServices = [
  {"order":1,"icon":"Sprout","titleNe":"कृषि उपज खरिद तथा बजार व्यवस्थापन","titleEn":"Farm Produce Purchase & Marketing","descriptionNe":"तपाईंको उत्पादन हामीलाई दिनुहोस्, बजार मूल्य अनुसारको रकम तपाईंकै ग्राहक नम्बरमा जम्मा हुन्छ।","descriptionEn":"Give us your produce and its market value is credited to your customer number.","detailsNe":"उत्पादन बेच्न धाउनुपर्ने, बिक्री नहुने र पैसा लिन जाँदा-आउँदा समय र खर्च लाग्ने समस्या घटाउने सेवा।","detailsEn":"Reduces the trouble of finding buyers, unsold produce, and the time and cost of travelling to collect and deposit payment."},
  {"order":2,"icon":"Store","titleNe":"एकै ठाउँमा सबै सामान","titleEn":"All Goods in One Place","descriptionNe":"आवश्यक सामान खोज्दै धेरै ठाउँ जानु नपरोस् भनेर एकै ठाउँबाट उपलब्ध गराउने।","descriptionEn":"Get the goods you need from one place instead of searching in many.","detailsNe":"सामान कहाँ पाइन्छ भनेर खोज्दा लाग्ने पैसा र समय बचाउने।","detailsEn":"Saves the money and time spent finding where each item is sold."},
  {"order":3,"icon":"Handshake","titleNe":"रोजगार व्यवस्थापन","titleEn":"Employment Management","descriptionNe":"कम्पनीले तोकेको स्थानमा तोकिए अनुसार काम गर्नुहोस्, पारिश्रमिक तपाईंको ग्राहक नम्बरमा जम्मा हुन्छ।","descriptionEn":"Work as assigned at the location we specify, and your pay is credited to your customer number.","detailsNe":"कामको पैसा कहिले पाइने भन्ने अनिश्चितता हटाउने उद्देश्यको सेवा।","detailsEn":"Aims to remove the uncertainty about when you will be paid for your work."},
  {"order":4,"icon":"Wallet","titleNe":"कमाइ तथा बचत व्यवस्थापन","titleEn":"Earnings & Savings Management","descriptionNe":"कामको पारिश्रमिक र सामान बिक्रीको रकम सिधै तपाईंको ग्राहक नम्बरमा जम्मा।","descriptionEn":"Pay for your work and money from your sales go straight to your customer number.","detailsNe":"जम्मा गर्न जाँदा-आउँदा लाग्ने समय र खर्च बचाउने। सेवाका सर्तहरू लागू हुनेछन्।","detailsEn":"Saves the time and cost of travelling to deposit money. Service terms apply."},
  {"order":5,"icon":"Coins","titleNe":"व्यापारिक साझेदारी तथा नाफा","titleEn":"Business Partnership & Profit Sharing","descriptionNe":"आवश्यक नपरी हामीसँग जम्मा रहेको रकममा ब्याज होइन, व्यापारिक नाफा।","descriptionEn":"Money you do not need and keep with us earns a share of business profit, not interest.","detailsNe":"तपाईंलाई पनि व्यापारमा साझेदार बनाउने। नाफा व्यापारको नतिजामा निर्भर हुन्छ र सर्तहरू लागू हुनेछन्।","detailsEn":"Makes you a partner in the business. Profit depends on business results, and terms apply."},
];
