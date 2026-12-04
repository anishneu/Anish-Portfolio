/** Profile + resume-sourced content for the portfolio shell */

export const profile = {
  name: 'Anish Kuila',
  headline:
    'Software Engineer | Full-Stack & AI/ML | Java, Python, React, Spring Boot, SQL | MS @ Northeastern University | RVCE ’22',
  tagline: 'Building production-grade full-stack systems with FastAPI, Spring Boot, React, and Node.js.',
  status: 'Open to 2026-2027 Software Engineer/Full-Stack roles',
  ticker:
    'Open to 2026-2027 Software Engineer/Full-Stack roles — full-time & intern · Willing to relocate to any city in the US',
  location: 'Boston, Massachusetts',
  residence: 'Boston, Massachusetts',
  phone: '+1 (617) 581-5833',
  citizenship: 'US Citizen',
  emails: {
    primary: 'anishkuila006@gmail.com',
    school: 'kuila.a@northeastern.edu',
  },
  links: {
    linkedin: 'https://www.linkedin.com/in/anish-kuila/',
    github: 'https://github.com/anishneu',
    portfolio: 'https://anishkuila.netlify.app',
  },
  quote: {
    text: 'The best way to predict the future is to create it.',
    attribution: 'Peter Drucker',
  },
  about: [
    'I’m Anish — a software engineer in Boston who likes building products people can actually pick up and use. I just finished my M.S. in Software Engineering Systems at Northeastern, after a B.E. in Computer Science at R.V. College of Engineering in Bangalore.',
    'Most of my recent work sits between APIs and interfaces: enterprise PLM with Keycloak RBAC, agentic RAG place research, a medical wholesale commerce platform, and NLP chat assistants. I care about systems that stay clear when they get complicated — clean contracts, sensible access control, and UIs that don’t make you fight them.',
    'Day to day I write a lot of Java, Python, and TypeScript, usually with Spring Boot, FastAPI, and React. Lately I’ve been going deeper on cloud delivery, testing, and AI-assisted workflows — RAG, local LLMs, and agentic pipelines — because that’s how I want to ship on a team: fast, but not sloppy.',
  ],
  languages: [
    { name: 'English', level: 100 },
    { name: 'Hindi', level: 80 },
    { name: 'Bengali', level: 70 },
  ],
  technicalProficiency: [
    {
      name: 'Programming Languages',
      level: 95,
      badges: ['Java', 'Python', 'TypeScript', 'JavaScript', 'SQL', 'Go', 'C/C++'],
    },
    {
      name: 'Frontend & UI',
      level: 90,
      badges: ['React', 'Vite', 'Tailwind CSS', 'Bootstrap', 'Material UI', 'MapLibre GL', 'Kendo UI', 'HTML/CSS'],
    },
    {
      name: 'Backend & Frameworks',
      level: 92,
      badges: ['Node.js', 'Express.js', 'Spring Boot', 'FastAPI', 'Django', 'Pydantic', 'Hibernate', 'REST APIs'],
    },
    {
      name: 'AI / Machine Learning',
      level: 88,
      badges: ['RAG', 'Agentic Workflows', 'LLM', 'Ollama', 'Hugging Face', 'PyTorch', 'TensorFlow', 'OpenCV'],
    },
    {
      name: 'Data & Cloud',
      level: 85,
      badges: ['MySQL', 'MongoDB', 'AWS', 'GCP', 'Docker', 'Terraform', 'GitHub Actions', 'CI/CD'],
    },
    {
      name: 'Testing, Security & Tools',
      level: 90,
      badges: ['Pytest', 'Vitest', 'Cypress', 'JUnit', 'Spring Security', 'Keycloak', 'Cursor', 'GitHub Copilot'],
    },
  ],
  certifications: [
    {
      title: 'Problem Solving (Intermediate)',
      issuer: 'HackerRank',
      issued: 'Mar 2026',
      url: 'https://www.hackerrank.com/certificates/ed4e7fc70fcd',
    },
    {
      title: 'AI Engineer Bootcamp 2025',
      issuer: 'Udemy',
      issued: 'Sep 2025',
    },
    {
      title: 'Spring Boot 3, Spring 6 & Hibernate',
      issuer: 'Udemy',
      issued: 'Jul 2024',
    },
    {
      title: 'Complete Web Development Bootcamp',
      issuer: 'Udemy',
      issued: 'Jan 2024',
    },
    {
      title: 'Java For Beginners',
      issuer: 'Scaler',
      issued: 'Nov 2022',
    },
    {
      title: 'Joy of Computing using Python',
      issuer: 'NPTEL',
      issued: 'Dec 2020',
    },
    {
      title: 'GCP Fundamentals: Core Infrastructure',
      issuer: 'Coursera',
      issued: 'Nov 2020',
    },
    {
      title: 'Software Development Processes',
      issuer: 'Coursera',
      issued: 'Nov 2020',
    },
  ],
  stats: [
    { label: 'Featured projects', value: '13' },
    { label: 'REST APIs shipped', value: '100+' },
    { label: 'Live demos', value: '3' },
    { label: 'Graduated', value: 'Dec ’25' },
  ],
};

export const experience = [
  {
    title: 'Software Engineer',
    company: 'Upwork',
    employmentType: 'Freelance',
    location: 'Boston, MA',
    workMode: 'Remote',
    dates: 'Oct 2026 – Present',
    logo: '/images/experience/upwork.svg',
    bullets: [],
  },
  {
    title: 'Machine Learning Intern',
    company: 'RVCE Centre of Excellence (Cisco Collaboration)',
    employmentType: 'Internship',
    location: 'Bangalore, India',
    workMode: 'Remote',
    dates: 'Sep 2021 – Dec 2021',
    logo: '/images/experience/rvce.png',
    bullets: [
      'Achieved ~85% accuracy across 40+ traffic sign classes by optimizing a Faster R-CNN pipeline on ~5000 CCTV images.',
      'Trained a vision model using data augmentation to handle blur, lighting variance, and occlusion in actual CCTV footage.',
      'Collaborated with a 3-member team to design, evaluate, and fine-tune the high-accuracy detection pipeline.',
    ],
  },
];

export const education = [
  {
    school: 'Northeastern University',
    degree: 'M.S. in Software Engineering Systems',
    location: 'Boston, MA',
    dates: 'Jan 2024 – Dec 2025',
    courses: [
      'Object Oriented Design',
      'Web Design',
      'Algorithms',
      'Enterprise Software Design',
      'Cloud Computing',
      'UI/UX Design',
    ],
  },
  {
    school: 'R.V. College of Engineering',
    degree: 'B.E. in Computer Science Engineering',
    location: 'Bangalore, India',
    dates: 'Jun 2018 – Aug 2022',
    courses: [
      'Data Structures',
      'Database Design',
      'Software Engineering',
      'AI/ML',
      'Operating Systems',
      'Networking',
      'Mobile App Development',
    ],
  },
];

export const skillGroups = [
  {
    title: 'Programming Languages',
    items: ['Java', 'Python', 'TypeScript', 'JavaScript', 'SQL', 'Go', 'C/C++'],
  },
  {
    title: 'Frontend & UI',
    items: [
      'React',
      'Vite',
      'Bootstrap',
      'Material UI',
      'Tailwind CSS',
      'MapLibre GL',
      'Telerik Kendo UI',
      'HTML/CSS',
      'Chakra UI',
      'AG Grid',
      'Framer Motion',
      'Figma',
    ],
  },
  {
    title: 'Backend & Frameworks',
    items: [
      'Node.js',
      'Express.js',
      'Spring Boot',
      'Pydantic',
      'FastAPI',
      'Django',
      'Hibernate',
      'REST APIs',
      'Maven',
    ],
  },
  {
    title: 'Data & Cloud',
    items: [
      'MySQL',
      'MongoDB',
      'AWS',
      'Google Cloud Platform (GCP)',
      'Docker',
      'Terraform',
      'GitHub Actions',
      'CI/CD',
      'Netlify',
      'Render',
    ],
  },
  {
    title: 'AI / Machine Learning',
    items: [
      'RAG',
      'Agentic Workflows',
      'LLM',
      'Ollama',
      'Hugging Face',
      'PyTorch',
      'TensorFlow',
      'OpenCV',
      'Keras',
      'scikit-learn',
    ],
  },
  {
    title: 'Testing & Security',
    items: [
      'Pytest',
      'JWT',
      'JUnit',
      'Vitest',
      'Spring Security',
      'Cypress',
      'Keycloak (OAuth2/RBAC)',
      'Playwright',
      'CodeQL',
    ],
  },
  {
    title: 'Tools',
    items: [
      'Git',
      'Linux',
      'Postman',
      'Swagger',
      'Figma',
      'Android Studio',
      'Unity',
      'Cursor',
      'Claude Code',
      'GitHub Copilot',
      'OpenAI',
      'VS Code',
    ],
  },
];

export const NAV_TABS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'contact', label: 'Contact' },
];
