/**
 * Anas bn Malik Centre — governance & About copy from client Word docs
 * (Website Information.docx + MANAGEMENT COMMITTEE … 2.docx).
 * Used when slug is anas-bn-malik.
 */

export type RosterPerson = {
  name: string
  role: string
  note?: string
}

export type FunctionGroup = {
  title: string
  items: string[]
}

export type CoreValue = {
  arabic: string
  title: string
  body: string
}

/** About Us — history, mission, vision, core values (doc 2). */
export const ANAS_ABOUT = {
  heroTitle: 'About the Centre',
  heroSubtitle:
    'A centre for the worship of Allah, Da’awah, and service to the Muslim Ummah — established 2012.',
  storyEyebrow: 'Our History',
  introHeading: 'Anas Bn Malik Islamic Centre',
  history: [
    'Anas Bn Malik Islamic Centre (ABMIC), located at AMSSCO Platinum City, Galadimawa, Abuja, was established in the year 2012 as a centre for the worship of Allah (SWT), propagation of the Deen (Da’awah), and service to the Muslim Ummah.',
    'Over the years, the Centre has developed beyond being a place of five daily prayers and Jumu’ah congregation into a vibrant Islamic community where Muslims come together for worship, Qur’anic and Islamic education, spiritual development, and charitable activities.',
  ],
  /** Namesake and narration — complements the Centre history; does not repeat it. */
  companion: [
    {
      title: 'A name that carries weight',
      body: 'The Centre is named after the noble Companion Anas ibn Malik (RA), remembered as Khadim Rasulillah — the servant of the Messenger of Allah ﷺ. His long companionship and humble service remain the measure of sincerity the Centre seeks in worship, knowledge, and care for the Ummah.',
    },
  ],
  hadith: {
    text: '“I served the Messenger of Allah ﷺ for ten years. By Allah, he never said to me ‘Uff’, and he never said about something I had done, ‘Why did you do that?’ nor about something I had left undone, ‘Why did you not do that?’”',
    source: 'Anas ibn Malik (RA) — Sahih al-Bukhari and Sahih Muslim',
  },
  vision:
    'To be a leading Islamic Centre dedicated to the worship of Allah, the advancement of authentic Islamic knowledge, and service to humanity.',
  mission:
    'To provide a spiritually enriching and organised Islamic institution that promotes worship, authentic Islamic knowledge, Da’awah, unity, charitable service, and the moral development of the Muslim Ummah.',
  coreValuesIntro:
    'The activities and administration of ABMIC are guided by the following fundamental Islamic values that define how we worship, serve, and relate with one another (brotherhood).',
  coreValues: [
    {
      arabic: 'Taqwa',
      title: 'Consciousness of Allah',
      body: 'We strive to make the consciousness and fear of Allah the foundation of our actions, decisions, and service to the Ummah.',
    },
    {
      arabic: 'Ilm',
      title: 'Knowledge',
      body: 'We promote the acquisition, teaching, and application of authentic Islamic knowledge based on the Qur’an and Sunnah.',
    },
    {
      arabic: 'Amanah',
      title: 'Trust',
      body: 'We regard every responsibility, position, and resource entrusted to us as an Amanah that must be managed faithfully, responsibly, and transparently.',
    },
    {
      arabic: 'Shura',
      title: 'Consultation',
      body: 'We encourage consultation, collective responsibility, and constructive engagement in matters concerning the administration and development of the Centre.',
    },
    {
      arabic: 'Ukhuwwah',
      title: 'Unity',
      body: 'We promote Islamic brotherhood, mutual respect, tolerance, and cooperation, recognising the importance of unity within the Muslim Ummah.',
    },
    {
      arabic: 'Rahmah',
      title: 'Compassion',
      body: 'We seek to demonstrate mercy, kindness, and concern for others, particularly the poor, vulnerable, and those experiencing hardship.',
    },
    {
      arabic: 'Khidmah',
      title: 'Service',
      body: 'We believe that serving the Ummah and humanity is a noble responsibility and an important expression of our Islamic values.',
    },
  ] satisfies CoreValue[],
}

export const ANAS_BOARD = {
  heroTitle: 'Board of Trustees',
  heroSubtitle: 'The highest governing structure of Anas Bn Malik Islamic Centre.',
  introHeading: 'Custodians of the Centre',
  introBody:
    'The Board is the highest governing structure of the Center with oversight responsibility on the activities of the Management Committee. It is the custodian of all assets and legal documents of the Center. The Board also considers and approves the annual budget of the Center as well as audited accounts.',
  membershipNote:
    'Membership of the Board is for life. However, a member can resign or be removed if he is found guilty of an offence by a court of law or is declared insane by a medical doctor.',
  members: [
    { name: 'Alhaji Aliyu Dikko', role: 'Chairman' },
    { name: 'Alhaji Muhammad Sabiu Baba', role: 'Member' },
    { name: 'Ambassador Ibrahim Mai-Sule', role: 'Member' },
    { name: 'Alhaji Mohammed Abbas', role: 'Member' },
    { name: 'Engr. Rabiu Baba', role: 'Member' },
    { name: 'Chief Imam of the Center', role: 'Member' },
    { name: 'Barr. Kabir Ahmed Tijjani', role: 'Member / Secretary' },
  ] satisfies RosterPerson[],
}

export const ANAS_MANAGEMENT = {
  heroTitle: 'Management Committee',
  heroSubtitle:
    'Day-to-day administration of Anas Bn Malik Islamic Centre under the guidance of the Board of Trustees.',
  purposeHeading: 'Purpose and objectives',
  purposeBody:
    'The Management Committee of Anas Bn Malik Islamic Centre (ABMIC) is responsible for the effective administration, coordination, and day-to-day management of the Centre in accordance with the Constitution of the Centre and under the overall guidance of the Board of Trustees (BoT).\n\nThe Committee seeks to ensure that the Centre remains a well-organized and vibrant institution for worship, Da’awah, and charitable activities.',
  functionsHeading: 'Functions of the Management Committee',
  /** Flat function list from client Management Committee doc 2. */
  functions: [
    'Overseeing the day-to-day administration and smooth operation of the Centre and its facilities.',
    'Implementing policies, programmes, and guidelines approved by the BoT.',
    'Coordinating religious programmes and activities of the Masjid in consultation with the Chief Imam.',
    'Promoting Islamic education, Da’awah, community service, and programmes that strengthen unity among members of the Ummah.',
    'Managing and supervising the Centre’s personnel, assets, and other resources.',
    'Preparing and overseeing the Centre’s programmes, budgets, income and expenditure, while ensuring transparency and prudent financial management.',
    'Establishing and supervising sub-committees or ad-hoc committees such as Ramadan Sub-Committee, Finance/Waqf Sub-Committee, Islamiya Governing Board, and Da’awah Sub-Committee that manage specific programmes and responsibilities.',
    'Mobilising resources and supporting charitable, welfare, and community development initiatives undertaken by the Centre.',
    'Reporting periodically to the Board of Trustees on the activities, finances, achievements, and challenges of the Centre.',
  ],
  /** Kept for older layout helpers; derived grouping is unused when `functions` is shown. */
  functionGroups: [] as FunctionGroup[],
  compositionHeading: 'Membership',
  compositionIntro:
    'The Management Committee is composed of responsible and committed members of the Ummah appointed in accordance with the Constitution of the Centre. The Committee is constituted to provide the range of experience, competence, and dedication required for effective management of the Centre.',
  compositionRoles: [
    'Chairman',
    'Secretary',
    'Financial Secretary',
    'Chief Imam',
    'Internal Auditor',
    'Other members assigned responsibilities in key areas of the Centre’s activities',
  ],
  members: [
    { name: 'Eng. Rabiu Baba', role: 'Chairman' },
    { name: 'Mal. Bashir Shagari', role: 'Member' },
    { name: 'Alh. Mohammed Datti Yola', role: 'Member' },
    { name: 'Alh. Kamal Arabi', role: 'Member' },
    { name: "Alh. Lawal Sa'ad", role: 'Member' },
    { name: 'Alh. Abdulmalik Mahdi', role: 'Member' },
    { name: 'Hajiya Kaltum Kyari Sandabe', role: 'Member' },
    { name: 'Alh. Muhammad Wada Muazu Lere', role: 'Member' },
    { name: 'Alh. Abubakar Yerima', role: 'Member' },
    { name: 'Prof. Abdurrahman Tahir', role: 'Member' },
    { name: 'Alh. Abdu Saleh Othman', role: 'Member' },
    { name: 'Prof. Abbas Umar Ibrahim', role: 'Member' },
    { name: 'Mal. Shehu Yahaya', role: 'Member' },
    { name: 'Alh. Abdulwasi Abdulghaniy', role: 'Secretary' },
  ] satisfies RosterPerson[],
  qualities: [] as string[],
  closing:
    'Through collective responsibility and cooperation with the BoT, the Management Committee strives to advance the mission of Anas Bn Malik Islamic Centre as a Centre of worship, knowledge, Da’awah, and service to humanity.',
}

export const ANAS_RAMADAN = {
  heroTitle: 'Ramadan Sub-Committee',
  heroSubtitle: 'Iftar, Tafsir, Taraweeh, and Tahajjud — serving the Ummah through the blessed month.',
  introHeading: 'Organising Ramadan at the Centre',
  introBody:
    'The Ramadan sub-committee is responsible for the organisation of the Ramadan programs and activities of the Center. These include Ramadan feeding (Iftar), Tafsirs, Taraweeh and Tahajjud prayers.',
  profileBlocks: [
    {
      title: 'Mandate',
      body: 'To facilitate its activities, the sub-committee solicits and collects donations in both cash and foodstuffs from the Muslim Ummah mainly in the Estate, but also from outside the estate.',
    },
    {
      title: 'Community feeding',
      body: 'The Center prepares foods in its in-house kitchens and feeds an average of 300 persons each day of the Ramadan.',
    },
    {
      title: 'Worship programmes',
      body: 'Tafsir is conducted separately for men and women, each day, while Taraweeh and Tahajjud prayers are conducted jointly.',
    },
  ],
  activityBlocks: [
    {
      title: 'Iftar feeding',
      body: 'Daily Iftar prepared in the Centre’s kitchens, serving about 300 persons throughout Ramadan with support from cash and foodstuff donations.',
    },
    {
      title: 'Tafsir sessions',
      body: 'Daily Tafsir held separately for men and women, strengthening understanding of the Qur’an during the blessed month.',
    },
    {
      title: 'Taraweeh & Tahajjud',
      body: 'Night prayers organised jointly for the congregation — Taraweeh and Tahajjud as part of the Centre’s Ramadan worship programme.',
    },
  ],
}

export const ANAS_DAWAH_MEMBERS: RosterPerson[] = [
  { name: 'Mallam Bashir Shagari', role: 'Chairman' },
  { name: 'Mal. Muhammad Bunyaminu Abubakar', role: 'Member' },
  { name: 'Mal. Ibrahim Nasiru Al-kanawy', role: 'Member' },
  { name: 'Mal. Kabiru Abubakar Makera', role: 'Welfare Officer' },
  { name: 'Mal. Abubakar Jibril Hassan', role: 'Member' },
  { name: 'Mal. Nasiru Lawal', role: 'Member' },
  { name: 'Mal. Muhammad Adam', role: 'Member' },
  { name: 'Mal. Husaini Muhammad', role: 'Asst Welfare Officer' },
  { name: 'Ahmad Umar', role: 'Member' },
  { name: 'Musa Muhammad Abdulkadir', role: 'Secretary' },
]

export const ANAS_ADMIN_STRUCTURE_INTRO =
  'The Centre is guided by the Board of Trustees, administered day-to-day by the Management Committee, and served through specialised sub-committees for Da’awah, Women in Da’awa, Ramadan, Zakah, Islamiya education, and finance.'

/** Islamiya Governing Board — functions requested by Management Committee. */
export const ANAS_ISLAMIYA_BOARD = {
  heading: 'Islamiya Governing Board',
  intro:
    'The Islamiya Governing Board is appointed by the Centre’s Management Committee to steward Qur’anic and Islamic learning under ABMIC.',
  functions: [
    'Oversight of Education and Curriculum of the Islamiya.',
    'Mobilising financial resources to support the Centre’s activities.',
  ],
  members: [
    { name: 'Mohammed Yola Datti', role: 'Chairman' },
    { name: 'Dr Shehu Misau', role: 'Vice Chairman' },
    { name: 'Dr Amina Kaita', role: 'Member' },
    { name: 'Kamal Olumoh', role: 'Member' },
    { name: 'Mohammad Rabiu Abubakar', role: 'Member' },
    { name: 'Tijjani Kabir', role: 'Secretary' },
  ] satisfies RosterPerson[],
}

/** AMSSCO Women in Da’awa — aim and objectives (client WhatsApp / email). */
export const ANAS_WOMEN_DAWAH = {
  heroTitle: 'AMSSCO Women in Da’awa',
  heroSubtitle:
    'Da’awa, charity, humanitarian assistance, and Islamic welfare — led by Muslim women of the Centre.',
  aimHeading: 'Aim',
  aim: 'To promote the teachings and values of Islam through Da’awa, charitable services, humanitarian assistance and Islamic welfare programmes, while fostering compassion, unity, moral development and social responsibility among Muslim women and the wider community.',
  objectivesHeading: 'Objectives',
  objectivesIntro: 'The objectives of AMSSCO Women in Da’awa shall be:',
  objectives: [
    {
      title: 'Promotion of Islam',
      body: 'To propagate the teachings of Islam in accordance with the Qur’an and Sunnah through lectures, seminars, Islamic enlightenment programmes and community outreach.',
    },
    {
      title: 'Charity and humanitarian services',
      body: 'To provide charitable assistance to the less privileged, including widows, orphans, vulnerable women, indigent families, the elderly and persons with disabilities.',
    },
    {
      title: 'Ramadan feeding programmes',
      body: 'To organise and support Ramadan feeding initiatives, including Iftar meals, distribution of food items and provision of essential supplies to needy individuals and families.',
    },
    {
      title: 'Islamic welfare',
      body: 'To provide financial, material and other forms of welfare assistance to deserving members of the Muslim community, particularly during Ramadan, Eid celebrations and other periods of hardship.',
    },
    {
      title: 'Support for orphans and vulnerable children',
      body: 'To contribute to the education, healthcare, feeding and general wellbeing of orphans and children from disadvantaged backgrounds.',
    },
    {
      title: 'Empowerment of women',
      body: 'To promote the educational, moral, social and economic development of Muslim women through skills acquisition, vocational training, counselling and other empowerment initiatives.',
    },
    {
      title: 'Islamic education and moral development',
      body: 'To encourage the study and understanding of the Qur’an, Hadith, Islamic jurisprudence and good moral conduct among women, children and young people.',
    },
    {
      title: 'Healthcare and medical assistance',
      body: 'To support access to healthcare through medical outreaches, health awareness campaigns and assistance to individuals who cannot afford essential medical treatment.',
    },
    {
      title: 'Community development',
      body: 'To initiate and support programmes that alleviate poverty, promote social welfare and improve the living conditions of vulnerable communities.',
    },
    {
      title: 'Zakah, Sadaqah and Sadaqah Jariyah',
      body: 'To encourage and facilitate charitable giving, voluntary donations and sustainable charitable projects in accordance with Islamic principles.',
    },
    {
      title: 'Unity and sisterhood',
      body: 'To foster cooperation, solidarity and mutual support among Muslim women and Islamic organisations in the pursuit of Da’awa and humanitarian objectives.',
    },
    {
      title: 'Partnership and collaboration',
      body: 'To collaborate with Islamic organisations, philanthropists, government agencies, community leaders and other relevant institutions to advance the objectives of the organisation.',
    },
    {
      title: 'Emergency relief',
      body: 'To provide assistance to individuals and families affected by poverty, displacement, disasters, illness and other emergencies.',
    },
    {
      title: 'Accountability in charitable activities',
      body: 'To promote transparency, integrity and responsible management of donations and other resources entrusted to the organisation for charitable and welfare purposes.',
    },
    {
      title: 'Service to humanity',
      body: 'To promote kindness, compassion, peaceful coexistence and service to humanity in accordance with Islamic teachings.',
    },
  ],
  members: [{ name: 'Hajiya Kaltum Kyari Sandabe', role: 'Chair' }] satisfies RosterPerson[],
}

/** Waqf Board of Trustees (Mutawallis) — client update Nov 2026. */
export const ANAS_WAQF_TRUSTEES = {
  heading: 'Waqf Trustees',
  intro:
    'The Waqf Fund is managed by a Board of Trustees (Mutawallis), guided by Shariah principles and accountable stewardship of endowment assets.',
  members: [
    { name: 'Dr. S. Yahaya', role: 'Chairman' },
    { name: 'Dr. Mansur Mukhtar', role: 'Vice Chairman' },
    { name: 'Alhaji Muhammad Sabiu Baba', role: 'Trustee' },
    { name: 'DCG (rtd) Musa Baba Mohammed', role: 'Trustee' },
    { name: 'Alhaji Imamauddeen Talba', role: 'Trustee' },
    { name: 'Alhaji Muhammad Wada Muazu', role: 'Trustee and Secretary' },
  ] satisfies RosterPerson[],
}

/** Finance Sub-Committee — client update Nov 2026. */
export const ANAS_FINANCE_COMMITTEE = {
  heroTitle: 'Finance Sub-Committee',
  heroSubtitle:
    'Mobilising and stewarding financial resources in support of the Centre’s programmes and services.',
  introHeading: 'Mandate',
  introBody:
    'The Finance Sub-Committee supports the Management Committee by mobilising financial resources and promoting prudent, transparent management of funds that sustain the Centre’s worship, Da’awah, education, and charitable activities.',
  members: [
    { name: 'Dr. S. Yahaya', role: 'Chair' },
    { name: 'Alhaji Muhammad Wada Muazu Lere', role: 'Member' },
    { name: 'Alhaji Abdulmalik Mahdi', role: 'Member' },
    { name: 'Dr. Shehu Misau', role: 'Member' },
    { name: 'Alhaji Abdu Saleh Othman', role: 'Member' },
    { name: 'Alhaji Kamal Arabi', role: 'Member' },
    { name: 'Alhaji Abdulwasi Abdulghaniyy', role: 'Member and Secretary' },
  ] satisfies RosterPerson[],
}

/** Current Waqf assets — client WhatsApp update. */
export const ANAS_WAQF_ASSETS = {
  heading: 'Current assets and investments',
  intro:
    'The Management Committee reports the following position of the Centre’s Waqf resources:',
  items: [
    'About ₦65 million in liquid resources, invested in Shariah-compliant financial assets.',
    'Two residential flats, which have been rented out.',
  ],
}

/** Masjid leadership — client correction Dec 2026. */
export const ANAS_LEADERS = [
  {
    id: 'anas-imam',
    name: 'Mallam Bashir Shagari',
    role: 'Imam',
    bio: 'Imam of Anas Bn Malik Islamic Centre Masjid.',
    category: 'imam' as const,
  },
  {
    id: 'anas-assistant-imam',
    name: 'Mal. Yakubu Mahmud',
    role: 'Assistant Imam',
    bio: 'Assistant Imam of Anas Bn Malik Islamic Centre Masjid.',
    category: 'imam' as const,
  },
]

/** Donation accounts — client instruction Dec 2026. Waqf gifts use the Waqf Fund account; every other gift uses the Centre account. */
export const ANAS_DONATION_ACCOUNTS = {
  waqf: {
    label: 'Waqf Fund',
    bankName: 'JAIZ Bank',
    accountName: 'ANAS BIN MALIK ISLAMIC CENTRE WAQF FUND',
    accountNumber: '0023423440',
  },
  centre: {
    label: 'Centre account',
    bankName: 'JAIZ Bank',
    accountName: 'ANAS BIN MALIK ISLAMIC CENTRE',
    accountNumber: '0000372945',
  },
}

/** Zakah Sub-Committee — appointment memo, 5 February 2026. */
export const ANAS_ZAKAH = {
  heroTitle: 'Zakah Sub-Committee',
  heroSubtitle: 'Collection and disbursement of Zakah in accordance with the Shariah.',
  introHeading: 'Overseeing Zakah at the Centre',
  introBody:
    'The Management Committee, at its sitting of 1 February 2026, constituted this sub-committee to oversee Zakah collection and disbursement. The appointment was issued on 5 February 2026.',
  functions: [
    'Solicit Zakah donations from the Ummah.',
    'Disburse Zakah funds in accordance with the Shariah stipulations.',
    'Monitor projects being funded by Zakah.',
    'Report its activities to the Management Committee.',
  ],
  members: [
    { name: 'Alhaji Kamal Ahmad Arabi', role: 'Chairman' },
    { name: 'Mallam Bashir Bello Shagari', role: 'Vice Chairman' },
    { name: 'Alhaji Lawan Sa’ad', role: 'Member' },
    { name: 'Malam Hussaini Mohammed', role: 'Member / Secretary' },
  ] satisfies RosterPerson[],
}

/** Ramadan Sub-Committee — client list. */
export const ANAS_RAMADAN_MEMBERS: RosterPerson[] = [
  { name: 'Comptroller (rtd) Abdul Saleh Othman', role: 'Chairman' },
  { name: 'Abubakar Yerima', role: 'Vice Chairman' },
  { name: 'Alh. Mohammed Yola Datti', role: 'Member' },
  { name: 'Mallam Idris Gwamna', role: 'Member' },
  { name: 'Alh. Muhammad Wada Muazu Lere', role: 'Member' },
  { name: 'Prof Abbas Umar', role: 'Member' },
  { name: 'Abdulmalik Mahdi', role: 'Member' },
  { name: 'Abdulwasi Abdulghaniyy', role: 'Secretary' },
  { name: 'Hajia Kaltum Kyari Sandabe', role: 'Ameerah of the Centre' },
]

export const ANAS_WAQF_CONTRIBUTE_NOTE =
  'Waqf contributions are paid into the Waqf Fund account: JAIZ Bank, ANAS BIN MALIK ISLAMIC CENTRE WAQF FUND, 0023423440. They may also be made at the office of the Centre or at the office of the Imam.'

export const ANAS_OFFICE_HOURS = [
  { label: 'Weekdays', value: '9:00 AM – 3:00 PM' },
  { label: 'Friday', value: '9:00 AM – 3:00 PM (Jum’uah programmes as announced)' },
]
