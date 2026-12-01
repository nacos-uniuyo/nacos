import { eq, like } from "drizzle-orm";
import { db } from "../db";
import {
  opportunity,
  person,
  platformSetting,
  project,
  schoolSession,
  sessionRole,
  user,
  department,
} from "../db/schema";
import { opportunityStatuses, opportunityTypes, projectCategories } from "../lib/enums";
import type { PlatformSettingValue, RichTextDoc, LeadContributor } from "../db/json";
import { markdownToRichTextDoc } from "../lib/richtext";
import { DEANS_MESSAGE_KEY } from "../server/queries/leadership";

function doc(...paragraphs: string[]): RichTextDoc {
  return {
    type: "doc",
    content: paragraphs.map((text) => ({
      type: "paragraph",
      content: [{ type: "text", text }],
    })),
  };
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const unsplash = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&h=675&q=80`;

const unsplashPortrait = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=600&h=600&q=80`;

const portraitImages = [
  unsplashPortrait("1531123897727-8f129e1688ce"),
  unsplashPortrait("1507003211169-0a1dd7228f2d"),
  unsplashPortrait("1573496359142-b8d87734a5a2"),
  unsplashPortrait("1500648767791-00dcc994a43e"),
  unsplashPortrait("1580489944761-15a19d654956"),
  unsplashPortrait("1506794778202-cad84cf45f1d"),
  unsplashPortrait("1534528741775-53994a69daeb"),
  unsplashPortrait("1519085360753-af0119f7cbe7"),
  unsplashPortrait("1544005313-94ddf0286df2"),
  unsplashPortrait("1522075469751-3a6694fb2f61"),
  unsplashPortrait("1517841905240-472988babdf9"),
  unsplashPortrait("1472099645785-5658abf4ff4e"),
  unsplashPortrait("1524504388940-b1c1722653e1"),
  unsplashPortrait("1504257432389-52343af06ae3"),
  unsplashPortrait("1539571696357-5a69c17a67c6"),
  unsplashPortrait("1517365830460-955ce3ccd263"),
  unsplashPortrait("1560250097-0b93528c311a"),
  unsplashPortrait("1573497019940-1c28c88b4f3e"),
];

const projectImages = [
  unsplash("1517694712202-14dd9538aa97"),
  unsplash("1555066931-4365d14bab8c"),
  unsplash("1518773553398-650c184e0bb3"),
  unsplash("1550751827-4bd374c3f58b"),
  unsplash("1504384308090-c894fdcc538d"),
  unsplash("1461749280684-dccba630e2f6"),
  unsplash("1526374965328-7f61d4dc18c5"),
  unsplash("1531297484001-80022131f5a1"),
  unsplash("1504639725590-34d0984388bd"),
  unsplash("1485827404703-89b55fcc595e"),
  unsplash("1516321318423-f06f85e504b3"),
  unsplash("1498050108023-c5249f4df085"),
  unsplash("1451187580459-43490279c0fa"),
  unsplash("1519389950473-47ba0277781c"),
  unsplash("1522071820081-009f0129c71c"),
  unsplash("1555949963-aa79dcee981c"),
  unsplash("1535223289827-42f1e9919769"),
  unsplash("1521737604893-d14cc237f11d"),
  unsplash("1558494949-ef010cbdcc31"),
  unsplash("1510511459019-5dda7724fd87"),
  unsplash("1581092160562-40aa08e78837"),
  unsplash("1515879218367-8466d910aaa4"),
  unsplash("1526498460520-4c246339dccb"),
  unsplash("1512758017271-d7b84c2113f1"),
  unsplash("1563986768609-322da13575f3"),
  unsplash("1507238691740-187a5b1d37b8"),
  unsplash("1496096265110-f83ad7f96608"),
  unsplash("1487058792275-0ad4aaf24ca7"),
  unsplash("1525547719571-a2d4ac8945e2"),
  unsplash("1531482615713-2afd69097998"),
];

const opportunityImages = [
  unsplash("1521737711867-e3b97375f902"),
  unsplash("1522202176988-66273c2fd55f"),
  unsplash("1531482615713-2afd69097998"),
  unsplash("1552664730-d307ca884978"),
  unsplash("1517245386807-bb43f82c33c4"),
  unsplash("1497215728101-856f4ea42174"),
  unsplash("1454165804606-c3d57bc86b40"),
  unsplash("1515187029135-18ee286d815b"),
  unsplash("1523240795612-9a054b0db644"),
  unsplash("1559136555-9303baea8ebd"),
  unsplash("1542744173-8e7e53415bb0"),
  unsplash("1522071820081-009f0129c71c"),
  unsplash("1504384308090-c894fdcc538d"),
  unsplash("1486312338219-ce68d2c6f44d"),
  unsplash("1521791136064-7986c2920216"),
  unsplash("1516321497487-e288fb19713f"),
  unsplash("1556761175-b413da4baf72"),
  unsplash("1531482615713-2afd69097998"),
  unsplash("1524178232363-1fb2b075b655"),
  unsplash("1529333166437-7750a6dd5a70"),
  unsplash("1519389950473-47ba0277781c"),
  unsplash("1497366216548-37526070297c"),
  unsplash("1517048676732-d65bc937f952"),
  unsplash("1522202176988-66273c2fd55f"),
];

type ProjectSeed = {
  title: string;
  tagline: string;
  description: string[];
  category: (typeof projectCategories)[number];
  status: "draft" | "submitted" | "approved" | "rejected";
  departmentSlug: string;
  sessionSlug: string | null;
  courseCode?: string;
  teamDisplayName?: string;
  leadContributors: LeadContributor[];
  repoUrl?: string;
  demoUrl?: string;
  featured?: boolean;
  rejectionReason?: string;
  image: string;
};

type OpportunitySeed = {
  title: string;
  orgName: string;
  orgUrl?: string;
  type: (typeof opportunityTypes)[number];
  status: (typeof opportunityStatuses)[number];
  location: string;
  applyUrl: string | null;
  hasInternalDetails?: boolean;
  description: string[];
  deadline?: string | null;
  departmentSlug?: string;
  rejectionReason?: string;
  image: string;
  scopeType: "faculty" | "department" | "session";
};

const projectSeeds: ProjectSeed[] = [
  {
    title: "CampusGuard Access Control",
    tagline: "A smart access control system for campus facilities using QR and RFID verification.",
    description: [
      "CampusGuard Access Control was built to solve a simple but persistent problem on campus: restricted spaces like labs, studios, and equipment rooms often rely on manual sign-in sheets or shared keys. Those systems are easy to bypass, hard to audit, and offer little visibility when something goes wrong. CampusGuard replaces that fragile process with a digital access flow that verifies identity at the point of entry and records every event in a central dashboard.",
      "The system combines QR code scanning and RFID card verification so it can work in different environments. Students and authorized staff can use a generated QR pass for quick entry, while RFID cards provide a fallback for areas where phone access is inconvenient. Each scan is validated against role and facility permissions before access is granted, which means the same platform can handle a public lab, a restricted hardware room, or a departmental office with different rules.",
      "On the administrative side, CampusGuard includes a real-time monitoring dashboard. Security personnel and facility managers can see who entered, when they entered, and which credential was used. The audit trail is searchable and filterable, making it useful not only for security incidents but also for routine operations like tracking lab usage, identifying peak hours, and confirming compliance with access policies.",
      "The technical implementation focuses on reliability and clarity. The entry flow is designed to respond quickly, even on modest hardware, because a slow gate creates queues and encourages people to work around the system. Events are stored with timestamps and facility metadata so reports can be generated later without reconstructing data from multiple sources.",
      "During testing, the team paid special attention to edge cases that break real-world access systems. These included expired passes, lost cards, duplicate scans, and network interruptions. CampusGuard handles these cases with clear feedback rather than silent failures, so users know whether access was denied, delayed, or needs manual review.",
      "CampusGuard also opens a path for future campus integrations. The same identity and event model could support attendance tracking for practical sessions, equipment checkout authorization, or emergency roll-call reporting. The project demonstrates how embedded systems and web software can work together to improve everyday campus operations.",
    ],
    category: "embedded_systems_hardware",
    status: "approved",
    departmentSlug: "computer-science",
    sessionSlug: "2024-2025",
    courseCode: "CSC 322",
    teamDisplayName: "Team Sentinel",
    leadContributors: [
      { name: "Winner Edwin", role: "Lead Developer" },
      { name: "Mene Gideon", role: "Hardware Engineer" },
    ],
    repoUrl: "https://github.com/nacos-uniuyo/campusguard",
    demoUrl: "https://campusguard-demo.vercel.app",
    featured: true,
    image: projectImages[0],
  },
  {
    title: "NACOS VoteChain",
    tagline: "A transparent student election platform with verifiable ballot records.",
    description: [
      "NACOS VoteChain was designed around a problem every student community understands: elections need to be fast and convenient, but they also need to be trusted. Traditional paper ballots can be transparent but slow to count, while naive digital voting systems can feel convenient but opaque. VoteChain explores a middle ground by providing a digital voting experience with verifiable ballot records and clear administrative controls.",
      "The platform starts with voter eligibility checks. Before a ballot is issued, the system confirms that the voter is eligible for the election and has not already voted. This step is critical for trust, because a secure ballot is meaningless if the voter roll is weak. Once eligibility is confirmed, the voter receives a ballot flow that is simple and mobile-friendly, reducing friction for students voting between classes or from off-campus locations.",
      "VoteChain's core design principle is auditability without exposing voter identity. Ballot records are structured so that election committees can verify counts and detect anomalies, while individual voter choices remain private. The system separates identity verification from ballot storage, which helps prevent accidental leaks and makes the voting process easier to explain to non-technical stakeholders.",
      "The admin dashboard provides real-time turnout tracking, election status controls, and result publication tools. Committee members can monitor participation rates, confirm that polling windows are open or closed as scheduled, and publish results only when the election has ended. This operational visibility is important because many election problems are procedural, not cryptographic.",
      "From an engineering perspective, the team focused on defensive design. The application handles duplicate submissions, invalid ballot payloads, and attempts to access election actions outside the allowed window. Error states are explicit, and critical actions are logged. The result is a prototype that treats election software as a high-trust system rather than a regular CRUD app.",
      "The project also serves as a learning platform for secure civic technology. Future iterations could include stronger cryptographic proofs, independent observer verification tools, and accessibility improvements for screen readers and low-bandwidth devices.",
    ],
    category: "cybersecurity",
    status: "approved",
    departmentSlug: "cybersecurity",
    sessionSlug: "2024-2025",
    courseCode: "CYB 411",
    teamDisplayName: "Cipher Crew",
    leadContributors: [
      { name: "Favour Sunday", role: "Security Lead" },
      { name: "Ryjack Steve", role: "Backend Engineer" },
    ],
    repoUrl: "https://github.com/nacos-uniuyo/votechain",
    featured: true,
    image: projectImages[1],
  },
  {
    title: "Uniuyo Course Planner",
    tagline: "A planning tool that helps students organize courses, prerequisites, and study schedules.",
    description: [
      "Uniuyo Course Planner addresses a familiar pain point for students: planning a semester is more than picking courses you like. Every course has prerequisites, credit loads, time slots, and departmental requirements. When students plan manually, they often discover conflicts late, miss prerequisites, or overload themselves with difficult courses in the same semester.",
      "The planner gives students a visual way to build a semester schedule. Courses can be added to a weekly timetable grid, and the system flags conflicts when two classes overlap. It also surfaces prerequisite relationships so students can see whether they are eligible to take a course before committing to it. This turns course planning from guesswork into a guided decision process.",
      "Beyond the timetable, the project includes workload awareness. Students can see how many credits they are taking, how their week is distributed, and where they have heavy days. This is especially useful for students balancing project-heavy courses, lab sessions, and part-time responsibilities. The goal is not just to create a valid schedule, but a sustainable one.",
      "The interface was designed to be calm and practical. Instead of overwhelming users with every possible rule at once, the planner highlights the most important issues first: clashes, missing prerequisites, and overloaded days. Students can experiment with different combinations and immediately see the consequences, which makes the tool useful during registration periods when decisions are time-sensitive.",
      "From a data perspective, the team modeled courses, prerequisites, sessions, and schedule slots as structured entities. This makes the planner extensible. The same foundation can support departmental curriculum maps, advisor review, or recommendations based on a student's progress. It also makes it possible to validate plans against official rules rather than relying on static advice.",
      "Uniuyo Course Planner shows how a student-facing product can reduce administrative friction. A better planning experience means fewer registration mistakes, fewer late course changes, and more confidence for students navigating complex degree requirements. It is a practical example of software engineering applied to a real campus workflow.",
    ],
    category: "software_engineering",
    status: "approved",
    departmentSlug: "software-engineering",
    sessionSlug: "2024-2025",
    courseCode: "SWE 312",
    teamDisplayName: "PlanIt",
    leadContributors: [{ name: "Adaeze Okon", role: "Frontend Developer" }],
    demoUrl: "https://course-planner-demo.vercel.app",
    image: projectImages[2],
  },
  {
    title: "Malware Sentinel Lab",
    tagline: "A sandbox environment for analyzing suspicious files and network behavior.",
    description: [
      "Malware Sentinel Lab is a controlled environment for studying suspicious files and network behavior without putting production systems at risk. For cybersecurity students, reading about malware is not enough. They need safe spaces to observe how malicious software behaves, what indicators it leaves behind, and how analysts can respond. This project creates that learning environment with structure and safety in mind.",
      "The lab workflow begins with sample intake. A suspicious file or trace is submitted into an isolated analysis environment where it can be examined without touching real user systems. The platform records metadata, execution observations, and network indicators, then organizes them into an analysis report. This gives students a repeatable process instead of ad hoc experimentation.",
      "One of the project's main goals is to teach indicator-based thinking. Rather than treating malware as a mysterious black box, the lab encourages students to identify concrete signals: unusual process behavior, unexpected outbound connections, file system changes, and persistence attempts. By documenting these indicators, students learn how detection rules and incident response playbooks are built in practice.",
      "The reporting layer is designed for learning and communication. Each analysis can produce a summary that explains what was observed, why it matters, and what response steps would be appropriate. This is important because cybersecurity work is not only technical analysis; it also requires clear communication to teammates, instructors, or decision-makers who need to act on the findings.",
      "Safety controls are central to the design. The project assumes that samples are dangerous and treats isolation as a first-class requirement. The lab emphasizes containment, controlled execution, and careful handling of artifacts. It also makes room for simulated samples and benign test cases so beginners can learn the workflow before handling more realistic scenarios.",
      "Malware Sentinel Lab gives students a bridge between classroom theory and SOC-style practice. It can grow into a richer training platform with predefined labs, scoring rubrics, and collaborative incident exercises. The project demonstrates that cybersecurity education benefits from tools that are both technically grounded and pedagogically thoughtful.",
    ],
    category: "cybersecurity",
    status: "submitted",
    departmentSlug: "cybersecurity",
    sessionSlug: "2024-2025",
    courseCode: "CYB 322",
    teamDisplayName: "Blue Team Lab",
    leadContributors: [
      { name: "Emem Bassey", role: "Security Analyst" },
      { name: "Idongesit Udo", role: "Researcher" },
    ],
    repoUrl: "https://github.com/nacos-uniuyo/malware-sentinel-lab",
    image: projectImages[3],
  },
  {
    title: "AgroSense IoT Monitor",
    tagline: "An IoT dashboard for monitoring soil moisture, temperature, and crop health.",
    description: [
      "AgroSense IoT Monitor was created to make small-scale farming decisions less dependent on guesswork. Farmers often rely on experience and visual inspection to decide when to irrigate or check crop conditions, but those signals can be late or incomplete. AgroSense uses low-cost sensors and a web dashboard to provide timely environmental data that supports better decisions.",
      "The system collects readings such as soil moisture, temperature, and ambient conditions from field sensors. These readings are transmitted to a dashboard where they can be viewed in real time. Instead of presenting raw sensor values only, the interface highlights trends and thresholds so users can quickly understand whether conditions are normal, drying out, or reaching risky levels.",
      "The hardware side of the project is built around practical constraints. Rural or semi-rural deployments may have unreliable power and connectivity, so the system is designed to be lightweight and tolerant of intermittent data. Sensor readings can be buffered and transmitted when a connection is available, reducing the risk of losing useful information during outages.",
      "AgroSense also considers the human side of agricultural technology. A dashboard full of charts is not helpful if it does not answer a farmer's real question. The project frames data around decisions: should irrigation happen now, is the soil drying faster than usual, and are temperature conditions drifting outside the expected range? This decision-first approach makes the data actionable.",
      "The team documented calibration and placement as part of the project because sensor accuracy depends heavily on installation. A soil moisture sensor placed poorly can produce misleading readings. AgroSense treats deployment guidance as part of the product, not an afterthought. That makes the project more realistic and more useful outside a lab demo.",
      "In the long term, AgroSense could expand to include crop-specific recommendations, weather forecast integration, and SMS alerts for low-connectivity users. The project shows how embedded systems, data visualization, and user-centered design can come together to support agriculture with practical, affordable technology.",
    ],
    category: "embedded_systems_hardware",
    status: "approved",
    departmentSlug: "computer-science",
    sessionSlug: "2024-2025",
    courseCode: "CSC 418",
    teamDisplayName: "GreenBits",
    leadContributors: [{ name: "Samuel Edet", role: "IoT Engineer" }],
    demoUrl: "https://agrosense-demo.vercel.app",
    image: projectImages[4],
  },
  {
    title: "ScholarMatch Recommender",
    tagline: "A recommendation engine that matches students with relevant scholarships.",
    description: [
      "ScholarMatch Recommender tackles a problem that costs students real opportunities: scholarships exist, but finding the ones you actually qualify for is exhausting. Information is scattered across websites, social media posts, and mailing lists, and eligibility criteria are often buried in long documents. Students miss deadlines not because they are unqualified, but because discovery is broken.",
      "The system builds a structured profile for each student, capturing academic interests, level, department, skills, and location preferences. Opportunities are also modeled as structured records with eligibility criteria, deadlines, and benefit types. This shared structure allows the recommender to compare student profiles against opportunities in a meaningful way rather than relying on simple keyword search.",
      "ScholarMatch's recommendation engine ranks opportunities by relevance. It considers hard constraints, like eligibility and deadline status, alongside softer signals, like field alignment and past interest. The result is a prioritized list that helps students focus on the best matches first. Instead of browsing dozens of irrelevant listings, a student can start with the few opportunities most likely to matter.",
      "The product also explains why an opportunity was recommended. A recommendation without context feels like a black box, and students need to trust the system before acting on it. ScholarMatch shows the matching factors, such as department fit, degree level, or deadline urgency. This transparency makes the recommendations more useful and helps students learn how to evaluate opportunities themselves.",
      "On the data side, the team designed the system to handle incomplete information. Real scholarship listings are messy, and student profiles are rarely perfect. The recommender degrades gracefully when fields are missing, making conservative suggestions rather than overconfident claims. It also highlights missing profile information that could improve future matches.",
      "ScholarMatch can grow into a full opportunity companion. Future features could include deadline reminders, application checklists, document templates, and feedback loops where students mark opportunities as applied, irrelevant, or successful. The project shows how data modeling and thoughtful UX can turn an overwhelming search problem into a manageable, supportive experience.",
    ],
    category: "artificial_intelligence_data",
    status: "approved",
    departmentSlug: "data-analytics",
    sessionSlug: "2024-2025",
    courseCode: "DAN 316",
    teamDisplayName: "DataForge",
    leadContributors: [
      { name: "Grace Inyang", role: "ML Engineer" },
      { name: "David Umoh", role: "Data Analyst" },
    ],
    repoUrl: "https://github.com/nacos-uniuyo/scholarmatch",
    image: projectImages[5],
  },
  {
    title: "Hostel Maintenance Tracker",
    tagline: "A ticketing system for reporting and resolving hostel maintenance issues.",
    description: [
      "Hostel Maintenance Tracker was inspired by a common campus frustration: maintenance problems are easy to notice but hard to resolve. A broken light, leaking pipe, or damaged door can be reported informally, forgotten, and reported again weeks later. The lack of a clear tracking system creates frustration for students and makes it difficult for administrators to prioritize work.",
      "The platform gives students a simple way to submit maintenance requests. Each report includes a description, location, category, and optional photo. This structured intake is important because 'the light is bad' is not actionable, but 'Block C, Room 12, bathroom light not working, photo attached' gives maintenance staff what they need to respond quickly.",
      "For administrators, the tracker provides a queue of requests with status, priority, and assignment information. Staff can triage urgent issues, assign tasks to the right team, and update progress as work is completed. Students can see the status of their requests, which reduces repeated complaints and builds trust in the process. Transparency is a key part of the product, not just an extra feature.",
      "The system also generates operational insight. Over time, administrators can see which hostels generate the most requests, which issue types recur, and how long resolution takes. This data can inform maintenance planning, budgeting, and preventive repairs. A pattern of repeated plumbing issues in one block, for example, is a signal that a deeper fix is needed.",
      "The design focuses on low-friction reporting. Students are more likely to report issues when the form is quick and mobile-friendly. The interface avoids unnecessary fields and uses clear categories so reports are consistent. At the same time, it captures enough detail to be useful, balancing ease of use with operational quality.",
      "Hostel Maintenance Tracker demonstrates how a simple workflow product can improve campus life. It does not try to solve every facilities problem; instead, it makes the reporting and resolution process visible and accountable. That visibility is often the first step toward better service.",
    ],
    category: "information_systems_networking",
    status: "submitted",
    departmentSlug: "information-systems",
    sessionSlug: "2024-2025",
    courseCode: "INS 304",
    teamDisplayName: "FixIt",
    leadContributors: [{ name: "Blessing Akpan", role: "Product Designer" }],
    image: projectImages[6],
  },
  {
    title: "Lecture Attendance AI",
    tagline: "Face-recognition assisted attendance tracking for large lecture halls.",
    description: [
      "Lecture Attendance AI explores the use of computer vision to make attendance capture faster in large lecture halls. Manual roll calls and paper sign-in sheets consume valuable class time and are vulnerable to proxy attendance. The project investigates whether face-recognition-assisted workflows can reduce friction while keeping the process accountable.",
      "The prototype captures classroom images or camera frames and compares detected faces against enrolled student records. Matches are suggested to the lecturer or course representative, who can confirm or correct them before final submission. This human-in-the-loop design is intentional. It acknowledges that automated recognition can make mistakes and that attendance records need a review step before they become official.",
      "Privacy and consent were treated as core design constraints, not afterthoughts. The system proposes clear opt-in flows, limited data retention, and restricted access to attendance records. It also includes manual override for students who cannot or do not want to be scanned. Any real deployment would need institutional policy approval, but the project makes those concerns visible in the design.",
      "The technical work covers face detection, matching thresholds, and attendance reporting. The team evaluated how lighting, camera angle, and class size affect recognition quality. These practical constraints matter because a system that works in a small demo room may fail in a crowded lecture hall. The project documents these limitations honestly rather than hiding them behind a polished interface.",
      "The analytics layer helps coordinators understand attendance patterns over time. Instead of only storing present/absent records, the system can show trends, repeated absences, and session-by-session participation. This can support early intervention for students who are struggling, as long as it is used responsibly and transparently.",
      "Although the project was returned for changes, it provides a valuable case study in responsible AI. It shows both the potential and the risks of applying computer vision in education. The next iteration needs stronger privacy safeguards, clearer consent mechanisms, and a more robust evaluation plan. That feedback is part of what makes the project realistic: good AI products are not just technically impressive, they are socially and operationally defensible.",
    ],
    category: "artificial_intelligence_data",
    status: "rejected",
    departmentSlug: "computer-science",
    sessionSlug: "2024-2025",
    courseCode: "CSC 425",
    teamDisplayName: "VisionLab",
    leadContributors: [{ name: "Imaobong Ekpo", role: "AI Researcher" }],
    rejectionReason: "The proposal needs a clearer privacy and consent plan before it can be approved for showcase.",
    image: projectImages[7],
  },
  {
    title: "NACOS Event Hub",
    tagline: "A centralized portal for tech events, meetups, and workshop registrations.",
    description: [
      "NACOS Event Hub brings student tech events into one place. Workshops, meetups, hackathons, and departmental talks often get announced across WhatsApp groups, posters, and social media, which makes it easy for students to miss them. Event Hub centralizes discovery, registration, and post-event feedback so the community can spend less time hunting for information and more time participating.",
      "The platform presents events in a clear calendar and list view. Students can filter by department, event type, or date, making it easy to find relevant opportunities. Each event page includes the key details: time, venue, speakers, registration link, and description. This consistency reduces the confusion that comes from scattered announcements with missing information.",
      "Registration is designed to be fast. Students can sign up with minimal friction, and organizers get a clear view of expected attendance. This helps with planning logistics like room size, materials, and refreshments. It also creates a record of participation that can be useful for reporting and community engagement tracking.",
      "After an event, the hub supports feedback collection. Organizers can ask attendees what worked, what didn't, and what topics they want next. This closes the loop between event delivery and community needs. Over time, the feedback data helps NACOS make better decisions about programming, timing, and format.",
      "The system is built to support multiple organizers. Departmental leads, student communities, and faculty collaborators can all publish events through a consistent workflow. This avoids the bottleneck of a single person managing every announcement while still keeping the public-facing experience coherent.",
      "Event Hub is a practical community infrastructure project. It improves communication, increases participation, and creates institutional memory around student activities. As it grows, it could integrate reminders, attendance check-in, speaker profiles, and event recaps, becoming a living archive of the faculty's technical community.",
    ],
    category: "software_engineering",
    status: "approved",
    departmentSlug: "software-engineering",
    sessionSlug: "2024-2025",
    courseCode: "SWE 214",
    teamDisplayName: "Gather",
    leadContributors: [{ name: "Ubong Effiong", role: "Full Stack Developer" }],
    demoUrl: "https://event-hub-demo.vercel.app",
    image: projectImages[8],
  },
  {
    title: "Network Pulse Monitor",
    tagline: "A lightweight network monitoring dashboard for campus lab infrastructure.",
    description: [
      "Network Pulse Monitor is a lightweight dashboard for tracking the health of campus lab networks. In many university environments, network issues are discovered only after students complain that the internet is down or a lab service is unreachable. This project aims to make network status visible before it becomes a classroom disruption.",
      "The system monitors key signals like uptime, latency, and device reachability. It presents them in a simple dashboard that non-specialist staff can understand at a glance. Instead of burying operators in raw logs, it highlights what matters: which devices are down, which links are slow, and whether an issue is new or recurring.",
      "Alerting is an important part of the design. When a device goes offline or latency crosses a threshold, the system can flag the issue for follow-up. The alerts are designed to be informative rather than noisy. Too many alerts cause fatigue; too few miss real problems. Network Pulse Monitor balances this by focusing on actionable status changes.",
      "The project also stores historical data. A one-time outage is annoying, but a pattern of outages at the same time every day suggests a deeper issue. Historical charts help administrators identify recurring problems, justify infrastructure upgrades, and verify whether a fix actually worked. This turns monitoring from reactive troubleshooting into operational learning.",
      "The implementation emphasizes simplicity and low overhead. Campus labs may not have dedicated observability platforms, so the tool needs to be easy to deploy and maintain. The dashboard uses clear visual cues and plain language, making it useful for lab assistants, IT staff, and department coordinators.",
      "Network Pulse Monitor can evolve into a more complete campus observability tool. Future versions could include service-level checks, notification channels, maintenance windows, and device grouping by lab or building. The project shows that good infrastructure tooling does not have to be complex; it has to be clear, reliable, and useful in daily operations.",
    ],
    category: "information_systems_networking",
    status: "approved",
    departmentSlug: "information-systems",
    sessionSlug: "2024-2025",
    courseCode: "INS 412",
    teamDisplayName: "NetWatch",
    leadContributors: [{ name: "Daniel Ekanem", role: "Network Engineer" }],
    repoUrl: "https://github.com/nacos-uniuyo/network-pulse-monitor",
    image: projectImages[9],
  },
  {
    title: "SecureFile Vault",
    tagline: "Encrypted file sharing for student project teams with role-based access.",
    description: [
      "SecureFile Vault addresses a common problem in student project teams: sharing files is easy, but sharing them securely is hard. Teams often pass documents through chat apps, email attachments, and public links with no expiry. That creates risk when files contain credentials, research data, or unpublished project materials.",
      "The platform provides encrypted file sharing with role-based access. Team members can upload files, assign permissions, and generate expiring links for external collaborators. The goal is to make secure sharing the default path, not a complicated extra step. If secure behavior is easier than insecure behavior, people are more likely to follow it.",
      "Access control is central to the design. Not every team member needs the same permissions. A project lead might manage uploads and access, while a contributor only needs to view or download specific files. SecureFile Vault models these roles explicitly, reducing the chance of accidental overexposure. Every access event is logged so teams can review who downloaded or viewed sensitive materials.",
      "The user experience is designed to be straightforward. Security products often fail because they are too complex for everyday users. SecureFile Vault keeps the workflow familiar: upload, share, set expiry, revoke access. The security mechanisms operate behind the scenes, while the interface focuses on the tasks users actually want to complete.",
      "The project also considers lifecycle management. Files should not live forever by default. Expiring links, revocation controls, and audit logs help teams manage access over time. This is especially important for student projects that change members each semester or involve external partners for a limited period.",
      "SecureFile Vault is a strong example of security-focused product design. It demonstrates that encryption and access control can be packaged in a usable interface. Future improvements could include client-side encryption, key recovery policies, and integration with project management tools, but the core idea is already clear: secure collaboration should be simple.",
    ],
    category: "cybersecurity",
    status: "approved",
    departmentSlug: "cybersecurity",
    sessionSlug: "2024-2025",
    courseCode: "CYB 318",
    teamDisplayName: "VaultOps",
    leadContributors: [{ name: "Esther Nse", role: "Security Engineer" }],
    repoUrl: "https://github.com/nacos-uniuyo/securefile-vault",
    image: projectImages[10],
  },
  {
    title: "Smart Queue Manager",
    tagline: "A digital queue system for campus service points and departmental offices.",
    description: [
      "Smart Queue Manager was built to reduce the frustration of physical waiting lines at campus service points. Whether students are waiting for document processing, advisory meetings, or departmental services, long queues waste time and create unnecessary crowding. The project replaces physical lines with a digital queue that students can monitor from their phones.",
      "The system issues digital tickets when a student joins a queue. Each ticket shows the current position, estimated wait, and service point. Students can wait nearby without standing in a packed corridor. When their turn approaches, the system notifies them, making the process calmer and more predictable.",
      "For staff, the queue dashboard provides a clear view of who is next, how long people have been waiting, and which service points are active. This helps offices manage flow during busy periods. Staff can pause a queue, call the next person, or mark a ticket as served, missed, or deferred. These simple controls make the system useful in real service environments.",
      "The analytics layer helps administrators understand demand patterns. By tracking peak hours, average wait times, and service duration, offices can make better staffing decisions. A queue that consistently spikes at certain hours may need more staff or a different appointment structure. The data turns anecdotal complaints into measurable operational insight.",
      "The design prioritizes accessibility and low friction. Students should be able to join a queue quickly, even on a slow connection. The interface uses clear status labels and large actions, avoiding unnecessary complexity. For offices that serve walk-ins, the system can also support manual ticket creation by staff.",
      "Smart Queue Manager shows how a small digital service can improve everyday campus experience. It does not change the underlying service, but it changes the waiting experience dramatically. The project can be extended with appointment slots, SMS notifications, and multi-office support, making it a practical foundation for campus service delivery.",
    ],
    category: "software_engineering",
    status: "submitted",
    departmentSlug: "software-engineering",
    sessionSlug: "2024-2025",
    courseCode: "SWE 321",
    teamDisplayName: "QueueLess",
    leadContributors: [{ name: "Aniefiok Udoh", role: "Backend Developer" }],
    image: projectImages[11],
  },
  {
    title: "DataViz Campus Insights",
    tagline: "An analytics dashboard that visualizes student participation and event trends.",
    description: [
      "DataViz Campus Insights turns raw student participation data into visual stories that leaders can act on. Student organizations collect a lot of data: event attendance, registrations, department participation, feedback, and engagement trends. But raw spreadsheets are hard to interpret quickly, especially when decisions need to be made before the next event or semester.",
      "The dashboard aggregates participation data and presents it through clear charts, summaries, and filters. Users can view trends by session, department, event type, or time period. This makes it easy to answer practical questions: which events attract the most students, which departments are underrepresented, and how engagement is changing over time.",
      "The project emphasizes clarity over visual noise. Data dashboards often fail by showing too much at once. Campus Insights focuses on a small set of meaningful metrics and gives them context. A chart is paired with a short summary so viewers understand what changed and why it matters. This makes the dashboard useful for both technical and non-technical student leaders.",
      "The data model supports clean filtering and comparison. Events, participants, departments, and sessions are treated as structured entities, which allows the system to generate consistent views. This structure also makes it easier to add new data sources later, such as feedback scores or volunteer participation.",
      "Campus Insights was designed with decision-making in mind. The goal is not to produce pretty charts; it is to help NACOS and department leaders plan better programs. If a workshop series has low retention, the team can investigate timing, topic, or promotion. If a department is consistently underrepresented, outreach can be adjusted.",
      "The project demonstrates the value of data storytelling in student communities. By making participation visible, it helps leaders move from assumptions to evidence. Future iterations could add automated reports, goal tracking, and exportable summaries for meetings, making the platform a regular part of community planning.",
    ],
    category: "artificial_intelligence_data",
    status: "approved",
    departmentSlug: "data-analytics",
    sessionSlug: "2024-2025",
    courseCode: "DAN 402",
    teamDisplayName: "Insight Squad",
    leadContributors: [{ name: "Peace Bassey", role: "Data Analyst" }],
    demoUrl: "https://campus-insights-demo.vercel.app",
    image: projectImages[12],
  },
  {
    title: "AutoGrader CLI",
    tagline: "A command-line tool for grading programming assignments with configurable test suites.",
    description: [
      "AutoGrader CLI is a command-line tool designed to make programming assignment grading more consistent and less time-consuming. Manual grading can be slow, subjective, and difficult to scale, especially when many students submit similar assignments. AutoGrader provides a structured way to run tests, collect results, and generate feedback.",
      "The tool works by running student submissions against a configurable test suite. Instructors or teaching assistants define expected inputs, outputs, and scoring rules. The CLI executes each test in a controlled way, captures results, and produces a summary report. This makes grading more repeatable and reduces the chance of missing cases when grading manually.",
      "Feedback quality is a key goal. A grade without explanation is frustrating for students. AutoGrader generates feedback that shows which tests passed, which failed, and what the expected behavior was. This helps students understand their mistakes and learn from them. It also gives instructors a consistent baseline for discussion when students ask questions about their grades.",
      "The CLI is designed to fit into existing workflows. It can be run locally by a teaching assistant, integrated into a CI pipeline, or used in batch mode for large classes. Configuration is kept simple and explicit, so course staff can adapt it to different assignments without rewriting the tool. Support for multiple languages makes it useful across introductory and advanced courses.",
      "The project also considers fairness and safety. Running untrusted student code requires care. AutoGrader emphasizes timeouts, isolated execution, and clear failure reporting so that one bad submission does not break the whole grading run. It also records results in a structured format for later review.",
      "AutoGrader CLI shows how developer tooling principles can improve education. By automating repetitive checks, it frees instructors to focus on higher-level feedback, code quality, and mentoring. Future extensions could include plagiarism signals, rubric-based scoring, and LMS integration, but the core value is already strong: consistent, fast, and explainable grading.",
    ],
    category: "software_engineering",
    status: "approved",
    departmentSlug: "computer-science",
    sessionSlug: "2024-2025",
    courseCode: "CSC 314",
    teamDisplayName: "CodeCheck",
    leadContributors: [{ name: "John Mark", role: "Tooling Engineer" }],
    repoUrl: "https://github.com/nacos-uniuyo/autograder-cli",
    image: projectImages[13],
  },
  {
    title: "PhishGuard Browser Extension",
    tagline: "A browser extension that warns users about suspicious links and phishing patterns.",
    description: [
      "PhishGuard Browser Extension helps users spot suspicious links and phishing patterns before they give away sensitive information. Phishing attacks often succeed not because of advanced hacking, but because users are rushed, distracted, or presented with convincing fake pages. PhishGuard adds a protective layer at the moment of browsing.",
      "The extension scans URLs and page signals when a user visits a site or hovers over a link. It looks for common phishing indicators such as suspicious domain patterns, misleading URL structures, and insecure form behavior. When it detects risk, it warns the user with a clear explanation rather than a cryptic technical message.",
      "Explanation is a major part of the product. A warning that just says 'dangerous site' can be ignored or misunderstood. PhishGuard tells the user why the page was flagged: the domain looks similar to a known brand, the form submits over an insecure channel, or the URL contains deceptive patterns. This educates users while protecting them, making the warning more effective over time.",
      "The extension also includes a reporting flow. Users can report suspicious pages, which helps improve the detection rules and builds a community signal. False positives can be flagged too, which is important for trust. A security tool that blocks too aggressively will be disabled; one that explains itself and accepts feedback has a better chance of staying installed.",
      "Performance and privacy were considered in the design. The extension needs to run quickly without slowing down browsing. It also should avoid collecting unnecessary browsing data. PhishGuard focuses on lightweight checks and transparent behavior, so users understand what is being inspected and why.",
      "PhishGuard is a practical cybersecurity project because it meets users where they are: in the browser. It combines technical detection with user education and thoughtful UX. Future versions could integrate threat intelligence feeds, organization-specific allowlists, and stronger reporting dashboards, but the core mission remains simple: help people pause before they get phished.",
    ],
    category: "cybersecurity",
    status: "approved",
    departmentSlug: "cybersecurity",
    sessionSlug: "2024-2025",
    courseCode: "CYB 205",
    teamDisplayName: "SafeBrowse",
    leadContributors: [{ name: "Mfoniso Akpan", role: "Security Researcher" }],
    repoUrl: "https://github.com/nacos-uniuyo/phishguard-extension",
    image: projectImages[14],
  },
  {
    title: "CampusNav AR",
    tagline: "An augmented reality navigation prototype for finding lecture halls and offices.",
    description: [
      "CampusNav AR is an augmented reality navigation prototype designed to help new students and visitors find their way around campus. Campus maps are useful, but they often fail at the last step: translating a 2D map into the real-world view in front of you. This project explores how AR overlays can make navigation more intuitive.",
      "The application uses a mobile camera view to display directional cues over the real environment. Users can select a destination, such as a lecture hall, office, or lab, and see arrows or markers guiding them along the route. This reduces the cognitive load of constantly comparing a map to physical surroundings, especially in unfamiliar buildings.",
      "The prototype focuses on key faculty locations first. Instead of trying to map the entire campus at once, it targets high-value destinations where students commonly get lost. This scoped approach makes the prototype feasible while still solving a real problem. It also allows the team to test the navigation experience in realistic conditions.",
      "Accessibility was considered in the design. AR is visual, so it cannot be the only navigation mode. CampusNav AR includes route descriptions and fallback directions that can be read or followed without relying entirely on the camera overlay. This makes the concept more inclusive and more robust in low-light or low-camera-quality situations.",
      "The technical challenges include location accuracy, indoor navigation, and device performance. GPS can be unreliable indoors, and AR overlays need to be stable enough to be trusted. The project documents these constraints and treats them as design inputs. A navigation tool that points confidently in the wrong direction is worse than no tool at all.",
      "CampusNav AR shows the potential of immersive interfaces for everyday campus problems. Even as a prototype, it makes a strong case for more intuitive wayfinding tools. Future work could integrate indoor beacons, accessible routing, and event-based destinations, turning campus navigation into a smoother experience for everyone.",
    ],
    category: "interdisciplinary",
    status: "submitted",
    departmentSlug: "computer-science",
    sessionSlug: "2024-2025",
    courseCode: "CSC 429",
    teamDisplayName: "WayFinders",
    leadContributors: [{ name: "Kufre Etim", role: "Mobile Developer" }],
    image: projectImages[15],
  },
  {
    title: "Research Paper Explorer",
    tagline: "A searchable repository for final-year research topics and abstracts.",
    description: [
      "Research Paper Explorer helps students discover past final-year research topics, abstracts, and related work. Every academic session produces valuable student research, but much of it becomes hard to find after submission. New students often struggle to identify what has already been done, which leads to duplicate topics or missed opportunities to build on prior work.",
      "The platform organizes research records by department, session, topic, and keywords. Students can search for areas of interest and quickly scan abstracts to see whether a project is relevant. This makes literature discovery faster and helps students start their research with a better understanding of the local academic landscape.",
      "The explorer also supports topic exploration. Instead of only returning exact keyword matches, it helps students browse related areas and see clusters of work. A student interested in network security, for example, can discover related projects in intrusion detection, malware analysis, or secure authentication. This encourages more informed topic selection.",
      "For supervisors and coordinators, the tool provides visibility into research trends. They can see which areas are overrepresented, which are underexplored, and how research interests have changed over time. This can inform supervision planning, topic guidance, and curriculum development.",
      "The project treats metadata quality as important. A search tool is only as good as the records it indexes. Research Paper Explorer emphasizes structured abstracts, author information, session tags, and department classification. This makes the repository easier to maintain and more useful as it grows.",
      "Research Paper Explorer is a practical academic infrastructure project. It preserves institutional knowledge and makes it accessible to the next cohort of students. Future improvements could include citation tracking, PDF attachments, supervisor profiles, and similarity warnings for proposed topics, creating a richer research discovery experience.",
    ],
    category: "theoretical_computing_research",
    status: "approved",
    departmentSlug: "computer-science",
    sessionSlug: "2024-2025",
    courseCode: "CSC 499",
    teamDisplayName: "ScholarSearch",
    leadContributors: [{ name: "Ekomobong Udofia", role: "Research Lead" }],
    demoUrl: "https://research-explorer-demo.vercel.app",
    image: projectImages[16],
  },
  {
    title: "Smart Energy Dashboard",
    tagline: "A monitoring dashboard for tracking power usage across campus buildings.",
    description: [
      "Smart Energy Dashboard was built to make campus energy consumption visible and understandable. In many institutions, electricity usage is treated as a fixed cost until bills arrive or outages occur. This project provides a near-real-time view of power usage across buildings so administrators can identify waste, spot anomalies, and make informed decisions.",
      "The dashboard collects consumption data from monitored buildings and presents it through trends, comparisons, and peak usage indicators. Users can see which buildings consume the most energy, how usage changes throughout the day, and where unusual spikes occur. This turns abstract utility data into operational insight.",
      "Anomaly detection is a key feature. A sudden spike in consumption outside normal hours may indicate faulty equipment, unauthorized usage, or inefficient scheduling. The dashboard highlights these patterns so facilities teams can investigate early. Even simple threshold-based alerts can prevent waste when they are timely and visible.",
      "The project also supports planning. Historical data helps administrators understand baseline consumption and evaluate the impact of interventions. If a building switches to more efficient lighting or adjusts equipment schedules, the dashboard can show whether the change actually reduced usage. This makes energy management evidence-based rather than anecdotal.",
      "The interface is designed for decision-makers, not just engineers. Charts are paired with plain summaries, and the most important metrics are surfaced first. Facilities staff can quickly understand the state of campus energy use without needing to interpret raw meter data. This accessibility is essential for adoption.",
      "Smart Energy Dashboard demonstrates how data visualization can support sustainability goals. Future extensions could include cost estimation, carbon impact metrics, automated alerts, and integration with building management systems. The project makes a clear case that you cannot manage what you cannot see.",
    ],
    category: "embedded_systems_hardware",
    status: "approved",
    departmentSlug: "information-systems",
    sessionSlug: "2024-2025",
    courseCode: "INS 418",
    teamDisplayName: "PowerSense",
    leadContributors: [{ name: "Nsikak Bassey", role: "Systems Engineer" }],
    image: projectImages[17],
  },
  {
    title: "Clinic Appointment System",
    tagline: "A scheduling platform for student health clinic appointments and reminders.",
    description: [
      "Clinic Appointment System addresses the inefficiency of walk-in queues and manual scheduling at student health clinics. When appointment handling is informal, students wait longer than necessary and clinic staff struggle to manage daily demand. This project provides a simple digital booking flow that benefits both sides.",
      "Students can view available appointment slots, book a time, and receive confirmation. The booking interface is designed to be quick and clear, reducing the friction that causes people to avoid scheduling. By moving routine appointments into a structured system, the clinic can reduce crowding and make walk-in capacity available for urgent cases.",
      "For clinic staff, the system provides a daily schedule view with appointment details, status updates, and cancellation handling. Staff can see what is coming, prepare for the day, and adjust when patients miss or reschedule. This operational visibility improves the clinic's ability to deliver timely care.",
      "The system also supports reminders. Missed appointments waste capacity and increase waiting times for others. Automated reminders help students remember their slots and reschedule if needed. Even a simple reminder flow can significantly improve attendance and clinic efficiency.",
      "Privacy and sensitivity were considered in the design. Health-related systems must handle user data carefully. The appointment system limits information exposure, uses role-appropriate access, and avoids storing unnecessary medical details in the scheduling flow. The focus is on scheduling, not clinical records.",
      "Clinic Appointment System is a practical service design project. It improves access to care by making the scheduling process predictable and manageable. Future improvements could include triage questions, staff shift management, and integration with campus identity systems, but the core value is immediate: less waiting, clearer schedules, and better use of clinic time.",
    ],
    category: "information_systems_networking",
    status: "approved",
    departmentSlug: "information-systems",
    sessionSlug: "2024-2025",
    courseCode: "INS 305",
    teamDisplayName: "HealthQueue",
    leadContributors: [{ name: "Enoabasi Imeh", role: "Product Engineer" }],
    demoUrl: "https://clinic-appointments-demo.vercel.app",
    image: projectImages[18],
  },
  {
    title: "AI Study Buddy",
    tagline: "A study assistant that generates practice questions from lecture notes.",
    description: [
      "AI Study Buddy helps students revise by turning lecture notes and study materials into practice questions, flashcards, and summaries. Many students struggle not because they lack materials, but because they do not know how to actively engage with them. Passive rereading feels productive but often leads to weak retention. This project encourages active recall and structured review.",
      "The system accepts study content and generates question sets that test understanding at different levels. Some questions check basic recall, while others push students to explain concepts, compare ideas, or apply knowledge to scenarios. This variety makes revision more effective and helps students identify gaps in their understanding.",
      "Flashcards provide another mode of study. Key terms, definitions, and concepts can be extracted and presented in a quick review format. Students can use short sessions to reinforce memory, making revision easier to fit into busy schedules. The flashcard flow is designed for speed and repetition, which are essential for retention.",
      "The project also includes summary prompts. Instead of replacing student thinking, the summaries are meant to scaffold it. Students can compare the generated summary with their own notes, spot missing points, and refine their understanding. The tool is positioned as a study companion, not a shortcut that removes learning.",
      "Responsible AI use is part of the design. Generated content can be wrong or incomplete, so the system encourages students to verify against their notes and course materials. It makes the source material visible and frames outputs as study aids. This honesty is important in educational AI products, where overconfidence can harm learning.",
      "AI Study Buddy shows how AI can support learning when it is designed around pedagogy. Future versions could include spaced repetition, progress tracking, and course-specific tuning. The core idea is strong: help students study actively, reflect on what they know, and close gaps before exams.",
    ],
    category: "artificial_intelligence_data",
    status: "submitted",
    departmentSlug: "data-analytics",
    sessionSlug: "2024-2025",
    courseCode: "DAN 320",
    teamDisplayName: "BrainBoost",
    leadContributors: [{ name: "Joy Akpan", role: "ML Engineer" }],
    image: projectImages[19],
  },
  {
    title: "Digital ID Verifier",
    tagline: "A verification service for student identity cards using signed QR payloads.",
    description: [
      "Digital ID Verifier provides a fast, secure way to validate student identity cards at events and access points. Physical ID checks can be slow and inconsistent, especially at large events where queues build quickly. Fake or altered IDs are also difficult to spot under pressure. This project uses signed QR payloads to make verification both faster and more reliable.",
      "Each digital ID contains a QR code with signed data. When scanned, the verifier checks the signature to confirm that the ID was issued by an authorized source and has not been tampered with. This cryptographic check is much stronger than visual inspection alone. It gives event staff confidence in the result without requiring them to understand the underlying security.",
      "The verification flow is designed for speed. Staff scan a code and get a clear valid/invalid result with relevant details. The interface avoids clutter and makes the decision obvious. In event settings, speed matters because slow verification creates bottlenecks and frustrates attendees.",
      "Offline support is an important design consideration. Campus events and entry points may have unreliable connectivity. Digital ID Verifier supports offline verification by using signed payloads that can be validated without a constant network connection. This makes the system more practical in real deployment conditions.",
      "The project also considers privacy. Verification should reveal only what is necessary for the task. An event check-in may only need to know that the person is a valid student, not every detail on their profile. The system is designed around minimal disclosure and controlled access to identity data.",
      "Digital ID Verifier demonstrates how cryptographic trust can be packaged in a simple user experience. Future improvements could include revocation lists, time-limited passes, and integration with attendance systems. The project shows that secure identity verification does not have to be slow or complicated.",
    ],
    category: "cybersecurity",
    status: "approved",
    departmentSlug: "cybersecurity",
    sessionSlug: "2024-2025",
    courseCode: "CYB 407",
    teamDisplayName: "TrustID",
    leadContributors: [{ name: "Ifiok Edet", role: "Security Engineer" }],
    repoUrl: "https://github.com/nacos-uniuyo/digital-id-verifier",
    image: projectImages[20],
  },
  {
    title: "Lab Inventory Manager",
    tagline: "An inventory system for tracking equipment, loans, and maintenance schedules.",
    description: [
      "Lab Inventory Manager helps departments keep track of equipment, loans, and maintenance in teaching and research labs. Labs often rely on spreadsheets or memory to manage valuable items, which leads to lost equipment, unclear responsibility, and delayed maintenance. This project creates a single source of truth for lab assets.",
      "The system records each item with details like category, location, condition, and identifier. Staff can see what equipment exists, where it is, and whether it is available. This visibility reduces time wasted searching for items and makes it easier to plan lab sessions around available resources.",
      "Loan tracking is a core feature. When a student or staff member borrows equipment, the system records who took it, when it was borrowed, and when it is due back. This creates accountability and reduces disputes. Automated reminders can help ensure items are returned on time, protecting the department's assets.",
      "Maintenance tracking is equally important. Equipment that breaks or degrades needs to be flagged, repaired, and inspected before returning to service. Lab Inventory Manager records maintenance status and history so faulty equipment is not accidentally issued. It also helps departments identify items that fail frequently and may need replacement.",
      "The reporting layer supports planning and budgeting. Departments can see utilization patterns, loss rates, and maintenance costs. This data is useful when requesting new equipment or justifying upgrades. Instead of relying on anecdotal complaints, administrators can present concrete evidence.",
      "Lab Inventory Manager is a practical operations tool. It improves accountability, reduces losses, and supports better lab planning. Future extensions could include barcode/QR scanning, reservation scheduling, and integration with course lab requirements. The project shows that good internal tools can have immediate, tangible impact.",
    ],
    category: "information_systems_networking",
    status: "approved",
    departmentSlug: "computer-science",
    sessionSlug: "2024-2025",
    courseCode: "CSC 306",
    teamDisplayName: "AssetTrack",
    leadContributors: [{ name: "Uduak Nnah", role: "Systems Analyst" }],
    image: projectImages[21],
  },
  {
    title: "CodeReview Buddy",
    tagline: "A collaborative code review tool for student team projects.",
    description: [
      "CodeReview Buddy is a collaborative review tool designed to help student teams learn good code review practices. In many student projects, code review is either skipped or reduced to superficial comments. This project creates a structured environment where feedback is specific, actionable, and tied to learning goals.",
      "The platform supports inline comments on code, allowing reviewers to point to exact lines and suggest improvements. Comments can be categorized as bugs, style issues, questions, or suggestions. This structure helps reviewers give clearer feedback and helps authors understand the nature of each comment.",
      "Review checklists guide students through important aspects of quality. Instead of reviewing based on gut feeling alone, students can check for correctness, readability, error handling, naming, and test coverage. The checklists are customizable, so instructors can align them with course objectives or project requirements.",
      "The tool also supports review assignments and rubrics. In a team or class setting, instructors can assign reviewers, set expectations, and track completion. This makes code review a teachable, assessable skill rather than an informal afterthought. Students learn not only to write code, but to read and critique it constructively.",
      "Feedback history is preserved so students can see how their code evolves across revisions. This creates a learning trail: what was flagged, how it was addressed, and what patterns recur. Over time, students can identify their common mistakes and improve their habits.",
      "CodeReview Buddy treats code review as a learning activity. It is not trying to replace professional tools like GitHub PR reviews, but to make the review process more accessible and educational for students. Future improvements could include AI-assisted suggestions, integration with Git repositories, and team analytics. The project emphasizes that good software is built through collaboration and thoughtful feedback.",
    ],
    category: "software_engineering",
    status: "draft",
    departmentSlug: "software-engineering",
    sessionSlug: "2024-2025",
    courseCode: "SWE 341",
    teamDisplayName: "PeerReview",
    leadContributors: [{ name: "Victor Inyang", role: "Frontend Developer" }],
    image: projectImages[22],
  },
  {
    title: "Traffic Flow Simulator",
    tagline: "A simulation model for analyzing traffic congestion around campus gates.",
    description: [
      "Traffic Flow Simulator models vehicle movement around campus gates during peak hours. Congestion at entry and exit points creates delays, safety risks, and frustration for students and staff. This project provides a way to test different management strategies before implementing them in the real world.",
      "The simulator represents vehicles, gates, arrival rates, and service times as configurable parameters. Users can model morning rush hour, event exit traffic, or normal daily flow. By adjusting variables like number of open gates, staffing, or entry checks, they can observe how the system responds under different conditions.",
      "Visualization is central to the project. Simulation results are presented as charts and flow indicators that show queue length, wait time, and throughput over time. This makes the model accessible to non-technical stakeholders. A facilities manager can see the impact of opening an extra gate without needing to read simulation code.",
      "The project is grounded in queuing theory and discrete event simulation concepts. It gives students a practical way to apply theoretical computing knowledge to a real problem. Assumptions are documented clearly, including arrival distributions, service rates, and simplifications. This transparency is important because a simulation is only useful when its limits are understood.",
      "Scenario comparison helps decision-making. Users can run multiple scenarios and compare outcomes side by side. For example, they can test whether adding a pedestrian lane, changing gate hours, or staggering class schedules reduces peak congestion. The simulator does not claim to predict reality perfectly, but it helps evaluate options systematically.",
      "Traffic Flow Simulator is a good example of computational modeling applied to campus operations. Future work could incorporate real traffic data, pedestrian flows, and emergency scenarios. The project shows how simulation can support better planning by making tradeoffs visible before resources are committed.",
    ],
    category: "theoretical_computing_research",
    status: "submitted",
    departmentSlug: "data-analytics",
    sessionSlug: "2024-2025",
    courseCode: "DAN 411",
    teamDisplayName: "SimCity Lab",
    leadContributors: [{ name: "Ekaette Udoh", role: "Modeling Lead" }],
    image: projectImages[23],
  },
  {
    title: "Campus Lost and Found",
    tagline: "A web app for reporting and recovering lost items on campus.",
    description: [
      "Campus Lost and Found provides a simple digital place for reporting and recovering lost items on campus. Losing a phone, ID card, key, or notebook is stressful, and the current recovery process often depends on luck, word of mouth, or scattered social media posts. This project creates a structured, searchable system for reconnecting people with their belongings.",
      "Users can post lost or found items with descriptions, locations, dates, and optional photos. Structured fields make posts easier to search and compare. A person who found a wallet near the library can post it with enough detail to be useful, while someone who lost an ID card can filter by location and item type to check for matches.",
      "The matching flow is designed to be practical. The system can suggest potential matches based on item category, location, and description keywords. It does not automatically hand over sensitive details; instead, it facilitates a safe contact process. This balances usefulness with privacy and safety.",
      "Trust and moderation are important. A lost-and-found platform can be abused if anyone can claim anything. The project includes basic verification steps, reporting tools, and guidelines for safe handoff. The goal is to make recovery easier without creating new risks for users.",
      "The interface is intentionally simple. People use lost-and-found tools in stressful moments, often on mobile devices. The posting flow is quick, the search is clear, and the status of an item can be updated when it is recovered. This simplicity increases the chance that people will actually use the system.",
      "Campus Lost and Found is a small but meaningful campus service. It solves a real everyday problem with a straightforward workflow. Future improvements could include campus location tagging, notification alerts for matching items, and integration with student ID verification for high-value items. The project shows that useful software does not always need to be complex.",
    ],
    category: "software_engineering",
    status: "approved",
    departmentSlug: "software-engineering",
    sessionSlug: "2024-2025",
    courseCode: "SWE 210",
    teamDisplayName: "Finder",
    leadContributors: [{ name: "Nsidibe Okon", role: "Full Stack Developer" }],
    demoUrl: "https://lost-and-found-demo.vercel.app",
    image: projectImages[24],
  },
  {
    title: "Threat Intel Dashboard",
    tagline: "A dashboard that aggregates cybersecurity threat feeds for student analysts.",
    description: [
      "Threat Intel Dashboard aggregates cybersecurity threat feeds into a single, student-friendly interface. Security students and club members often hear about threats in fragments: a news article here, a CVE there, a social media post somewhere else. This project brings those signals together so learners can explore threats systematically.",
      "The dashboard collects public threat indicators and organizes them by severity, category, source, and date. Users can filter for ransomware, phishing campaigns, vulnerable software, or recent advisories. This structure helps students move from passive reading to active analysis. Instead of just consuming news, they can look for patterns and relationships.",
      "The project includes tagging and annotation. Students can label indicators, add notes, and track which threats are relevant to their labs or interests. This makes the dashboard a learning workspace, not just a feed reader. Over time, the annotations create a shared knowledge base for the security community.",
      "Weekly summaries help make the information manageable. Threat intelligence can be overwhelming, and beginners especially need help identifying what matters. The dashboard can generate a digest of notable threats, explaining why they are significant and what kind of systems they affect. This supports learning without drowning users in noise.",
      "The design is careful about source transparency. Threat intelligence is only useful when users know where it came from and how reliable it is. Each indicator includes source metadata and timestamps. The dashboard does not present unverified information as certainty; it encourages critical evaluation.",
      "Threat Intel Dashboard is a strong educational tool for cybersecurity students. It bridges the gap between classroom concepts and real-world threat landscapes. Future versions could include IOC export, MITRE ATT&CK mapping, and alert subscriptions. The project shows how good information design can make complex security data accessible and actionable.",
    ],
    category: "cybersecurity",
    status: "submitted",
    departmentSlug: "cybersecurity",
    sessionSlug: "2024-2025",
    courseCode: "CYB 430",
    teamDisplayName: "ThreatWatch",
    leadContributors: [{ name: "Unwana Bassey", role: "Threat Analyst" }],
    image: projectImages[25],
  },
  {
    title: "Student Feedback Analyzer",
    tagline: "NLP analysis of course feedback to surface common themes and sentiment.",
    description: [
      "Student Feedback Analyzer helps departments make sense of course feedback at scale. End-of-course surveys often produce valuable comments, but reading hundreds of responses manually is slow and inconsistent. Important patterns can be missed, and sensitive comments need to be handled carefully. This project uses NLP to surface themes and sentiment while preserving student privacy.",
      "The system processes anonymous feedback and groups comments into themes such as course pacing, lecture clarity, assessment difficulty, lab support, or learning materials. It also estimates sentiment so departments can see not just what students talked about, but how they felt about it. This gives coordinators a quick overview before diving into individual comments.",
      "Privacy is a core requirement. Feedback is sensitive, and students need to trust that their responses will not be used to identify them. The analyzer works with anonymized data, avoids exposing raw identifying details, and emphasizes aggregate reporting. The goal is to improve courses, not to surveil students.",
      "The dashboard presents findings in a clear, actionable format. Instead of a wall of charts, it highlights top themes, representative comments, and trend changes over time. A coordinator can quickly see that students consistently praise lab sessions but struggle with assessment timing. That kind of insight supports concrete improvements.",
      "The project also acknowledges the limits of automated analysis. NLP models can misclassify sarcasm, mixed sentiment, or domain-specific language. The system presents results as decision support, not absolute truth. Users can drill down into underlying comments and correct interpretations where needed. This human oversight is essential for responsible use.",
      "Student Feedback Analyzer demonstrates how AI can support academic quality improvement when used carefully. Future work could include multilingual support, trend alerts, and instructor-facing action tracking. The project balances technical capability with ethical responsibility, which is exactly what educational analytics needs.",
    ],
    category: "artificial_intelligence_data",
    status: "approved",
    departmentSlug: "data-analytics",
    sessionSlug: "2024-2025",
    courseCode: "DAN 423",
    teamDisplayName: "SignalLab",
    leadContributors: [{ name: "Mbakara Etuk", role: "NLP Engineer" }],
    image: projectImages[26],
  },
  {
    title: "Open Source Contribution Tracker",
    tagline: "A tracker for student open-source contributions and mentorship progress.",
    description: [
      "Open Source Contribution Tracker helps students build and demonstrate a habit of contributing to open source projects. Many students want to get involved in open source but find it difficult to know where to start, how to track progress, or how to present their contributions professionally. This project provides structure and visibility for that journey.",
      "The tracker lets students log contributions such as pull requests, issues, documentation updates, and code reviews. Each entry can include links, status, mentor feedback, and reflections. This turns scattered activity into a coherent record of growth. It also helps students see that open source contribution is broader than just writing code.",
      "Mentorship is a key part of the design. Students can record feedback from mentors or community reviewers, making it easier to learn from each interaction. This feedback loop encourages improvement and helps students identify skills they need to develop, such as communication, testing, or documentation.",
      "The project also supports goal setting. Students can set targets for contributions per month, types of contributions, or specific projects they want to engage with. Progress tracking makes the process tangible and motivating. It also helps program organizers or clubs monitor participation in open source initiatives.",
      "The profile view helps students showcase their work. A well-organized contribution history is valuable for internships, scholarships, and community recognition. The tracker makes it easy to present contributions with context, not just a list of links. This helps others understand the impact and scope of the work.",
      "Although the project was returned for changes, it has a clear and useful direction. The next iteration needs a sharper scope and a working prototype to demonstrate the core workflow. With those improvements, it can become a valuable tool for students building their open source presence and for communities supporting new contributors.",
    ],
    category: "software_engineering",
    status: "rejected",
    departmentSlug: "software-engineering",
    sessionSlug: "2024-2025",
    courseCode: "SWE 330",
    teamDisplayName: "OSS Path",
    leadContributors: [{ name: "Iniobong Asuquo", role: "Developer Advocate" }],
    rejectionReason: "Add clearer project scope and a working prototype link before resubmitting.",
    image: projectImages[27],
  },
  {
    title: "Robotics Arm Controller",
    tagline: "A microcontroller-based robotic arm with a web control interface.",
    description: [
      "Robotics Arm Controller is a microcontroller-based project that demonstrates precise servo control through a web interface. Robotic arms are a compelling way to learn embedded systems because they combine hardware, software, timing, and physical constraints. This project makes those concepts tangible by letting users control arm movements from a browser.",
      "The system connects a web control interface to a microcontroller that drives servo motors. Users can adjust joint positions, execute preset movements, and observe how commands translate into physical motion. This immediate feedback loop makes learning engaging and helps students understand the relationship between software signals and mechanical behavior.",
      "Calibration and safety are central to the design. Servos have physical limits, and commanding them beyond those limits can damage hardware or cause unsafe movement. The controller enforces range constraints, supports calibration routines, and documents safe operating procedures. These guardrails are essential in any project that bridges software and physical systems.",
      "The web interface is designed for clarity. Each joint control is labeled, and preset actions help users test common movements without manually configuring every angle. Status feedback shows the current command state, making it easier to debug communication or calibration issues. The interface is simple enough for demonstrations but structured enough for real lab use.",
      "The project also documents the hardware side thoroughly. Schematics, wiring, component choices, and assembly notes are part of the deliverable. This documentation makes the project reproducible and useful as a teaching resource. Other students can learn from it, rebuild it, or extend it without starting from scratch.",
      "Robotics Arm Controller opens the door to more advanced robotics work. Future extensions could include inverse kinematics, path recording, computer vision integration, or collaborative control. The project demonstrates strong embedded systems fundamentals and shows how web technologies can make hardware projects more accessible and interactive.",
    ],
    category: "embedded_systems_hardware",
    status: "approved",
    departmentSlug: "computer-science",
    sessionSlug: "2024-2025",
    courseCode: "CSC 416",
    teamDisplayName: "MechaLab",
    leadContributors: [{ name: "Edidiong Udo", role: "Embedded Engineer" }],
    repoUrl: "https://github.com/nacos-uniuyo/robotics-arm-controller",
    image: projectImages[28],
  },
  {
    title: "Digital Notice Board",
    tagline: "A digital signage system for departmental announcements and schedules.",
    description: [
      "Digital Notice Board replaces static paper notices with a managed digital display system for departmental announcements. Paper boards are easy to ignore, hard to update, and often cluttered with outdated information. This project provides a central way to publish timely, relevant notices on screens around campus.",
      "The system allows administrators to create, schedule, and target notices. A notice can be scheduled to appear during a specific period, displayed on specific screens, or targeted to a particular department or audience. This scheduling capability keeps content fresh and relevant, reducing the noise that makes physical boards ineffective.",
      "The display interface is designed for readability at a distance. Notices use clear typography, strong hierarchy, and concise layouts so viewers can understand the message quickly. Because the display may be seen in passing, the design prioritizes the most important information: what, when, where, and who it affects.",
      "Content management is simple for administrators. They can create notices, preview them, and publish or update them without technical skills. This ease of use is critical for adoption. A digital signage system that requires a developer for every update will not be maintained. The project focuses on a workflow that non-technical staff can own.",
      "The system also supports operational reliability. Notices should display even when network conditions are imperfect, and outdated content should expire automatically. These practical concerns are part of making the system trustworthy. A notice board that shows stale information quickly loses credibility.",
      "Digital Notice Board is a useful campus communication infrastructure project. It improves how information flows through departments and reduces the clutter of outdated announcements. Future improvements could include emergency alerts, event calendar integration, and analytics on notice engagement. The project shows that even simple communication tools benefit from thoughtful design and management.",
    ],
    category: "information_systems_networking",
    status: "approved",
    departmentSlug: "information-systems",
    sessionSlug: "2024-2025",
    courseCode: "INS 301",
    teamDisplayName: "NoticeFlow",
    leadContributors: [{ name: "Aniekan Effiong", role: "Frontend Developer" }],
    demoUrl: "https://digital-notice-board-demo.vercel.app",
    image: projectImages[29],
  },
];

const opportunitySeeds: OpportunitySeed[] = [
  {
    title: "Google Summer of Code 2027 Prep Fellowship",
    orgName: "Open Source Community Africa",
    orgUrl: "https://oscafrica.org",
    type: "scholarship",
    status: "approved",
    location: "Remote",
    applyUrl: "https://summerofcode.withgoogle.com",
    description: [
      "A mentorship-focused fellowship for students preparing to contribute to open source through Google Summer of Code.",
      "Participants receive guidance on proposal writing, community engagement, and making meaningful first contributions.",
    ],
    deadline: "2027-03-15T23:59:59Z",
    image: opportunityImages[0],
    scopeType: "faculty",
  },
  {
    title: "Andela Nigeria Engineering Internship",
    orgName: "Andela",
    orgUrl: "https://andela.com",
    type: "job",
    status: "approved",
    location: "Lagos / Hybrid",
    applyUrl: "https://andela.com/careers",
    description: [
      "Andela is looking for early-career software engineers to join product teams building for global clients.",
      "The role includes mentorship, code reviews, and hands-on experience with modern web technologies.",
    ],
    deadline: "2026-12-20T23:59:59Z",
    image: opportunityImages[1],
    scopeType: "faculty",
  },
  {
    title: "NITDA Cybersecurity Training Scholarship",
    orgName: "NITDA",
    orgUrl: "https://nitda.gov.ng",
    type: "scholarship",
    status: "approved",
    location: "Abuja / Remote",
    applyUrl: "https://nitda.gov.ng",
    description: [
      "A scholarship program supporting Nigerian students pursuing cybersecurity certifications and practical training.",
      "Selected participants receive training resources, exam vouchers, and mentorship from industry professionals.",
    ],
    deadline: "2027-01-30T23:59:59Z",
    departmentSlug: "cybersecurity",
    image: opportunityImages[2],
    scopeType: "department",
  },
  {
    title: "Flutterwave Backend Developer SIWES",
    orgName: "Flutterwave",
    orgUrl: "https://flutterwave.com",
    type: "siwes_it",
    status: "approved",
    location: "Lagos",
    applyUrl: "https://flutterwave.com/careers",
    description: [
      "Flutterwave is offering SIWES placements for students interested in backend engineering and payment infrastructure.",
      "Interns will work with experienced engineers on APIs, reliability, and developer tooling.",
    ],
    deadline: "2027-02-28T23:59:59Z",
    departmentSlug: "software-engineering",
    image: opportunityImages[3],
    scopeType: "department",
  },
  {
    title: "Microsoft Learn Student Ambassador Program",
    orgName: "Microsoft",
    orgUrl: "https://studentambassadors.microsoft.com",
    type: "partnership",
    status: "approved",
    location: "Remote",
    applyUrl: "https://studentambassadors.microsoft.com",
    description: [
      "Join a global community of student leaders who build technical skills and help others learn Microsoft technologies.",
      "Ambassadors get access to resources, mentorship, and opportunities to host workshops on campus.",
    ],
    deadline: "2027-04-10T23:59:59Z",
    image: opportunityImages[4],
    scopeType: "faculty",
  },
  {
    title: "KPMG Data Analytics Internship",
    orgName: "KPMG Nigeria",
    orgUrl: "https://kpmg.com/ng",
    type: "siwes_it",
    status: "approved",
    location: "Lagos",
    applyUrl: "https://kpmg.com/ng/en/home/careers.html",
    description: [
      "KPMG is accepting applications for data analytics interns to support audit and advisory teams.",
      "The internship offers exposure to real business datasets, dashboards, and reporting workflows.",
    ],
    deadline: "2027-01-15T23:59:59Z",
    departmentSlug: "data-analytics",
    image: opportunityImages[5],
    scopeType: "department",
  },
  {
    title: "Paystack Junior Frontend Engineer",
    orgName: "Paystack",
    orgUrl: "https://paystack.com",
    type: "job",
    status: "submitted",
    location: "Lagos / Remote",
    applyUrl: "https://paystack.com/careers",
    description: [
      "Paystack is hiring junior frontend engineers who care about craft, accessibility, and product quality.",
      "You will work on customer-facing interfaces and internal tools used by thousands of businesses.",
    ],
    deadline: "2026-12-10T23:59:59Z",
    image: opportunityImages[6],
    scopeType: "faculty",
  },
  {
    title: "GitHub Campus Expert Program",
    orgName: "GitHub Education",
    orgUrl: "https://education.github.com",
    type: "partnership",
    status: "approved",
    location: "Remote",
    applyUrl: "https://education.github.com/campus_experts",
    description: [
      "Become a GitHub Campus Expert and grow the developer community at your university.",
      "The program provides training, support, and resources for hosting technical events and workshops.",
    ],
    deadline: "2027-05-01T23:59:59Z",
    image: opportunityImages[7],
    scopeType: "faculty",
  },
  {
    title: "UNIUYO ICT Directorate SIWES Placement",
    orgName: "UNIUYO ICT Directorate",
    orgUrl: "https://uniuyo.edu.ng",
    type: "siwes_it",
    status: "approved",
    location: "Uyo",
    applyUrl: "https://uniuyo.edu.ng",
    description: [
      "The ICT Directorate offers SIWES placements for students interested in campus IT operations and support.",
      "Interns will assist with network maintenance, user support, and internal system documentation.",
    ],
    deadline: "2027-02-10T23:59:59Z",
    departmentSlug: "information-systems",
    image: opportunityImages[8],
    scopeType: "department",
  },
  {
    title: "MTN Nigeria Graduate Developer Program",
    orgName: "MTN Nigeria",
    orgUrl: "https://www.mtn.ng",
    type: "job",
    status: "approved",
    location: "Lagos",
    applyUrl: "https://www.mtn.ng/careers",
    description: [
      "MTN Nigeria's graduate developer program offers structured training and real product experience.",
      "Participants rotate through engineering teams and work on systems that serve millions of customers.",
    ],
    deadline: "2027-03-01T23:59:59Z",
    image: opportunityImages[9],
    scopeType: "faculty",
  },
  {
    title: "Cisco Networking Academy Scholarship",
    orgName: "Cisco",
    orgUrl: "https://www.netacad.com",
    type: "scholarship",
    status: "approved",
    location: "Remote",
    applyUrl: "https://www.netacad.com",
    description: [
      "Cisco Networking Academy scholarships support students learning networking fundamentals and security.",
      "Recipients gain access to courses, labs, and certification preparation materials.",
    ],
    deadline: "2027-06-30T23:59:59Z",
    departmentSlug: "information-systems",
    image: opportunityImages[10],
    scopeType: "department",
  },
  {
    title: "Interswitch Product Design Internship",
    orgName: "Interswitch",
    orgUrl: "https://www.interswitchgroup.com",
    type: "siwes_it",
    status: "submitted",
    location: "Lagos",
    applyUrl: "https://www.interswitchgroup.com/careers",
    description: [
      "Interswitch is offering SIWES opportunities for students interested in product design and user research.",
      "Interns will collaborate with engineers and designers on fintech products used across Africa.",
    ],
    deadline: "2027-01-20T23:59:59Z",
    image: opportunityImages[11],
    scopeType: "faculty",
  },
  {
    title: "AWS Cloud Practitioner Voucher Program",
    orgName: "Amazon Web Services",
    orgUrl: "https://aws.amazon.com",
    type: "sponsorship",
    status: "approved",
    location: "Remote",
    applyUrl: "https://aws.amazon.com/training",
    description: [
      "AWS is sponsoring cloud practitioner exam vouchers for students building foundational cloud skills.",
      "The program includes learning paths, practice resources, and community support.",
    ],
    deadline: "2027-04-15T23:59:59Z",
    image: opportunityImages[12],
    scopeType: "faculty",
  },
  {
    title: "DevCareer Tech Scholarship",
    orgName: "DevCareer",
    orgUrl: "https://devcareer.io",
    type: "scholarship",
    status: "approved",
    location: "Remote",
    applyUrl: "https://devcareer.io",
    description: [
      "DevCareer provides scholarships and mentorship for African students pursuing careers in technology.",
      "The program supports learning tracks in frontend, backend, design, and data.",
    ],
    deadline: "2027-02-05T23:59:59Z",
    image: opportunityImages[13],
    scopeType: "faculty",
  },
  {
    title: "NCC Research Grant for Final Year Projects",
    orgName: "Nigerian Communications Commission",
    orgUrl: "https://www.ncc.gov.ng",
    type: "sponsorship",
    status: "approved",
    location: "Nigeria",
    applyUrl: "https://www.ncc.gov.ng",
    description: [
      "The NCC research grant supports final-year projects focused on communications, networking, and digital inclusion.",
      "Selected teams receive funding, mentorship, and an opportunity to present their work.",
    ],
    deadline: "2027-03-20T23:59:59Z",
    departmentSlug: "computer-science",
    image: opportunityImages[14],
    scopeType: "department",
  },
  {
    title: "Google Developer Groups Campus Lead",
    orgName: "Google Developer Groups",
    orgUrl: "https://gdg.community.dev",
    type: "partnership",
    status: "approved",
    location: "Uyo",
    applyUrl: "https://gdg.community.dev",
    description: [
      "Lead the GDG on Campus chapter and help students learn modern development tools and practices.",
      "You will organize events, connect with mentors, and build a local developer community.",
    ],
    deadline: "2027-05-20T23:59:59Z",
    image: opportunityImages[15],
    scopeType: "faculty",
  },
  {
    title: "SpaceX-Inspired Embedded Systems Challenge",
    orgName: "National Space Research and Development Agency",
    orgUrl: "https://nasrda.gov.ng",
    type: "sponsorship",
    status: "submitted",
    location: "Abuja",
    applyUrl: "https://nasrda.gov.ng",
    description: [
      "A challenge grant for student teams building embedded systems prototypes with real-world applications.",
      "Teams receive equipment support and present their prototypes to a panel of engineers.",
    ],
    deadline: "2027-04-30T23:59:59Z",
    departmentSlug: "computer-science",
    image: opportunityImages[16],
    scopeType: "department",
  },
  {
    title: "DataCamp for Classrooms",
    orgName: "DataCamp",
    orgUrl: "https://www.datacamp.com",
    type: "scholarship",
    status: "approved",
    location: "Remote",
    applyUrl: "https://www.datacamp.com/donates",
    description: [
      "Free DataCamp access for classroom cohorts learning data science, analytics, and Python.",
      "The program supports lecturers and student groups with curated learning tracks.",
    ],
    deadline: "2027-07-01T23:59:59Z",
    departmentSlug: "data-analytics",
    image: opportunityImages[17],
    scopeType: "department",
  },
  {
    title: "SystemSpecs Graduate Trainee Program",
    orgName: "SystemSpecs",
    orgUrl: "https://systemspecs.com.ng",
    type: "job",
    status: "approved",
    location: "Lagos",
    applyUrl: "https://systemspecs.com.ng/careers",
    description: [
      "SystemSpecs is recruiting graduate trainees for software engineering, QA, and infrastructure roles.",
      "The program offers structured learning, mentorship, and exposure to enterprise software delivery.",
    ],
    deadline: "2027-01-25T23:59:59Z",
    image: opportunityImages[18],
    scopeType: "faculty",
  },
  {
    title: "CyberSafe Foundation Training Grant",
    orgName: "CyberSafe Foundation",
    orgUrl: "https://cybersafefoundation.org",
    type: "scholarship",
    status: "approved",
    location: "Remote",
    applyUrl: "https://cybersafefoundation.org",
    description: [
      "A training grant for students pursuing careers in cybersecurity, governance, and digital safety.",
      "Participants receive structured learning, mentorship, and community support.",
    ],
    deadline: "2027-02-18T23:59:59Z",
    departmentSlug: "cybersecurity",
    image: opportunityImages[19],
    scopeType: "department",
  },
  {
    title: "MainOne Network Engineering SIWES",
    orgName: "MainOne",
    orgUrl: "https://www.mainone.net",
    type: "siwes_it",
    status: "approved",
    location: "Lagos",
    applyUrl: "https://www.mainone.net/careers",
    description: [
      "MainOne offers SIWES placements for students interested in network engineering and infrastructure operations.",
      "Interns gain exposure to enterprise networks, monitoring, and incident response.",
    ],
    deadline: "2027-03-05T23:59:59Z",
    departmentSlug: "information-systems",
    image: opportunityImages[20],
    scopeType: "department",
  },
  {
    title: "Hack4Futo Open Innovation Sponsorship",
    orgName: "Hack4Futo",
    orgUrl: "https://hack4futo.com",
    type: "sponsorship",
    status: "rejected",
    location: "Owerri",
    applyUrl: "https://hack4futo.com",
    description: [
      "Sponsorship opportunity for student teams building civic technology solutions.",
      "Selected teams receive travel support and prototype funding.",
    ],
    deadline: "2026-11-30T23:59:59Z",
    image: opportunityImages[21],
    scopeType: "faculty",
    rejectionReason: "The opportunity is outside the current posting window and needs updated event details.",
  },
  {
    title: "Postman Student API Certification",
    orgName: "Postman",
    orgUrl: "https://www.postman.com",
    type: "partnership",
    status: "approved",
    location: "Remote",
    applyUrl: "https://www.postman.com/student-program",
    description: [
      "Earn the Postman Student API certification and learn practical API design, testing, and documentation.",
      "The program is beginner-friendly and includes hands-on exercises.",
    ],
    deadline: "2027-08-01T23:59:59Z",
    image: opportunityImages[22],
    scopeType: "faculty",
  },
  {
    title: "NACOS UNIUYO Alumni Mentorship Grant",
    orgName: "NACOS UNIUYO Alumni Network",
    orgUrl: "https://nacosuniuyo.org",
    type: "sponsorship",
    status: "approved",
    location: "Uyo / Remote",
    applyUrl: "https://nacosuniuyo.org/opportunities",
    description: [
      "A small grant and mentorship package for student teams building community-impact software projects.",
      "Recipients receive funding support, alumni mentorship, and showcase opportunities.",
    ],
    deadline: "2027-02-14T23:59:59Z",
    image: opportunityImages[23],
    scopeType: "faculty",
  },
  {
    title: "Faculty of Computing Undergraduate Research Grant",
    orgName: "Faculty of Computing, UNIUYO",
    orgUrl: "https://uniuyo.edu.ng",
    type: "scholarship",
    status: "approved",
    location: "University of Uyo",
    applyUrl: null,
    hasInternalDetails: true,
    description: [
      "Institutional funding and lab mentorship supporting final-year research into applied machine learning, cybersecurity, and distributed systems.",
      "Interested students should review the eligibility criteria on this page and submit their proposal through the faculty research office.",
    ],
    deadline: "2027-01-30T23:59:59Z",
    image: opportunityImages[0],
    scopeType: "faculty",
  },
  {
    title: "NACOS UNIUYO Hackathon Sponsorship",
    orgName: "NACOS UNIUYO",
    orgUrl: "https://nacosuniuyo.org",
    type: "sponsorship",
    status: "approved",
    location: "Uyo, Akwa Ibom",
    applyUrl: null,
    hasInternalDetails: true,
    description: [
      "Travel grants, cloud credits, and technical mentorship for student teams competing in national and regional hackathons.",
      "Apply through the NACOS secretariat with your team details, target hackathon, and a short budget plan.",
    ],
    deadline: "2027-03-10T23:59:59Z",
    image: opportunityImages[1],
    scopeType: "faculty",
  },
  {
    title: "Departmental SIWES Placement Support",
    orgName: "Faculty of Computing, UNIUYO",
    orgUrl: "https://uniuyo.edu.ng",
    type: "siwes_it",
    status: "approved",
    location: "Uyo / Akwa Ibom",
    applyUrl: null,
    hasInternalDetails: true,
    description: [
      "The faculty maintains a curated list of SIWES placement partners for computing students. This internal listing provides application instructions and departmental contact points.",
      "Students should prepare their SIWES letter, CV, and preferred placement area before contacting the department coordinator.",
    ],
    deadline: "2027-04-01T23:59:59Z",
    departmentSlug: "computer-science",
    image: opportunityImages[8],
    scopeType: "department",
  },
  {
    title: "NACOS Peer Tutoring Fellowship",
    orgName: "NACOS UNIUYO Academic Committee",
    orgUrl: "https://nacosuniuyo.org",
    type: "partnership",
    status: "approved",
    location: "University of Uyo",
    applyUrl: null,
    hasInternalDetails: true,
    description: [
      "A peer tutoring fellowship for senior students who want to support foundational computing courses through structured study sessions.",
      "Selected fellows receive recognition, mentorship experience, and priority access to NACOS leadership opportunities.",
    ],
    deadline: "2027-02-20T23:59:59Z",
    image: opportunityImages[4],
    scopeType: "faculty",
  },
  {
    title: "Faculty Software Lab Assistantship",
    orgName: "Faculty of Computing, UNIUYO",
    orgUrl: "https://uniuyo.edu.ng",
    type: "job",
    status: "approved",
    location: "University of Uyo",
    applyUrl: null,
    hasInternalDetails: true,
    description: [
      "A part-time lab assistantship for students who can support software lab sessions, equipment setup, and basic troubleshooting.",
      "Applicants should check the role requirements on this page and submit their application through the departmental office.",
    ],
    deadline: "2027-01-18T23:59:59Z",
    departmentSlug: "software-engineering",
    image: opportunityImages[6],
    scopeType: "department",
  },
  {
    title: "NACOS Women in Computing Mentorship Circle",
    orgName: "NACOS UNIUYO",
    orgUrl: "https://nacosuniuyo.org",
    type: "partnership",
    status: "approved",
    location: "Uyo / Remote",
    applyUrl: null,
    hasInternalDetails: true,
    description: [
      "A mentorship circle connecting women in computing with alumni, faculty, and industry professionals for career guidance and skill development.",
      "Participation details, meeting schedules, and application instructions are managed internally by the NACOS community team.",
    ],
    deadline: null,
    image: opportunityImages[15],
    scopeType: "faculty",
  },
];

const initialDeansMessage = {
  kind: "deans_message",
  heading: "Welcome to the Faculty of Computing",
  body: "On behalf of the faculty and leadership of the University of Uyo, I welcome both returning students and fresh minds stepping into the world of computing. Our commitment is to foster genuine technical capacity, ethical leadership, and impactful innovation. Engage deeply with your studies, collaborate across departments, and build tools that solve tangible problems for our society.",
  authorName: "Prof. Uduak A. Umoh",
  authorTitle: "Dean, Faculty of Computing",
} satisfies PlatformSettingValue;

const TYPE_FOCUS_COPY: Record<
  (typeof opportunityTypes)[number],
  { heading: string; bullets: string[]; eligibility: string; steps: string[] }
> = {
  siwes_it: {
    heading: "Industrial Training Scope & Learning Outcomes",
    bullets: [
      "**Hands-on Engineering Practice:** Work alongside experienced technical teams on live production systems and internal tools.",
      "**Structured Logbook & Supervision:** Receive regular check-ins aligned with UNIUYO SIWES evaluation and industrial supervisor sign-offs.",
      "**Technical Mentorship:** Participate in weekly code reviews, architecture walkthroughs, and team retrospectives.",
    ],
    eligibility:
      "Open to 300-level and 400-level students preparing for their mandatory SIWES industrial attachment, with strong fundamentals in programming, systems analysis, or networking.",
    steps: [
      "Prepare an updated one-page CV highlighting coursework projects, GitHub repositories, and relevant technical skills.",
      "Obtain your official SIWES introductory letter from the Departmental Coordinator or Faculty SIWES office.",
      "Submit your application before the stated deadline and monitor your email for technical screening dates.",
    ],
  },
  scholarship: {
    heading: "Award Benefits & Academic Support",
    bullets: [
      "**Financial Support:** Covers tuition stipends, research hardware, or specialized training credits depending on award tier.",
      "**Community & Mentorship:** Direct pairing with alumni fellows, open-source maintainers, and faculty advisers.",
      "**Showcase Opportunities:** Recipients present their outcomes at faculty seminars and national student conferences.",
    ],
    eligibility:
      "Open to full-time undergraduate students in good academic standing across the Faculty of Computing who demonstrate consistent initiative and community contribution.",
    steps: [
      "Draft a concise statement of purpose outlining your technical goals and academic track record.",
      "Compile supporting links to published projects, open-source contributions, or academic transcripts.",
      "Complete the submission form early and keep a copy of your confirmation receipt for departmental records.",
    ],
  },
  sponsorship: {
    heading: "Sponsorship Package & Event Support",
    bullets: [
      "**Team & Event Backing:** Provides compute credits, hackathon prizes, travel stipends, or hardware kits for student builders.",
      "**Visibility & Judging:** Winning teams receive feedback from engineering leaders and partner recruiters.",
      "**Post-Event Incubation:** High-potential prototypes may be nominated for extended product mentorship.",
    ],
    eligibility:
      "Available to registered NACOS UNIUYO student teams, technical clubs, and project cohorts building verifiable prototypes.",
    steps: [
      "Form a balanced team and prepare a short pitch deck or prototype demonstration.",
      "Review the programme guidelines and confirm alignment with the sponsor focus areas.",
      "Submit your team registration through the official portal or departmental liaison desk.",
    ],
  },
  partnership: {
    heading: "Programme Structure & Community Impact",
    bullets: [
      "**Structured Cohort Tracks:** Combines guided study circles, peer accountability, and hands-on workshops.",
      "**Faculty & Alumni Access:** Connect directly with experienced engineers, researchers, and past NACOS leaders.",
      "**Portfolio Deliverables:** Finish the cycle with documented projects, case studies, or peer-reviewed presentations.",
    ],
    eligibility:
      "Open to motivated students across Computer Science, Software Engineering, Cybersecurity, Information Systems, and Data Analytics.",
    steps: [
      "Review the cohort schedule and confirm your weekly availability for live sessions.",
      "Register your interest with the organizing committee or via the internal application channel.",
      "Attend the onboarding orientation to be matched with a study group or mentor.",
    ],
  },
  job: {
    heading: "Role Responsibilities & Growth Path",
    bullets: [
      "**Production Delivery:** Collaborate with product designers and senior engineers to ship reliable features.",
      "**Engineering Craft:** Write tested, maintainable code and participate actively in pull request reviews.",
      "**Career Progression:** Clear feedback cycles designed to transition early-career talent into full-time specialists.",
    ],
    eligibility:
      "Tailored for final-year students, fresh graduates, and part-time student builders with demonstrable project portfolios.",
    steps: [
      "Tailor your CV to emphasize shipped software, internships, and measurable technical impact.",
      "Verify that all live demo links and public code repositories are clean and documented.",
      "Apply directly using the official link and prepare for a practical technical interview.",
    ],
  },
};

function buildOpportunityArticle(seed: OpportunitySeed): RichTextDoc {
  const focus = TYPE_FOCUS_COPY[seed.type];
  const scopeNote =
    seed.scopeType === "department" && seed.departmentSlug
      ? `Targeted specifically at students within the **${seed.departmentSlug.replace(/-/g, " ")}** track, though qualified peers across the faculty are encouraged to explore the requirements.`
      : "Open across all five departments in the Faculty of Computing at the University of Uyo.";

  const markdown = [
    `## Overview`,
    ...seed.description,
    `> Hosted by **${seed.orgName}** (${seed.location}). ${scopeNote}`,
    `## ${focus.heading}`,
    focus.bullets.map((b) => `- ${b}`).join("\n"),
    `## Eligibility & Expectations`,
    focus.eligibility,
    `## How to Apply`,
    focus.steps.map((s, idx) => `${idx + 1}. ${s}`).join("\n"),
  ].join("\n\n");

  return markdownToRichTextDoc(markdown);
}

type StaffSeed = {
  fullName: string;
  roleTitle: string;
  departmentSlug: string | null;
  currentRole: string;
  currentCompany: string;
  bioMarkdown: string;
  quote: string;
  sortOrder: number;
  isFeaturedHomepage?: boolean;
};

const staffSeeds: StaffSeed[] = [
  {
    fullName: "Prof. Uduak A. Umoh",
    roleTitle: "Dean, Faculty of Computing",
    departmentSlug: "computer-science",
    currentRole: "Professor of Computer Science",
    currentCompany: "University of Uyo",
    bioMarkdown: [
      "## Academic Leadership & Vision",
      "Prof. Uduak A. Umoh serves as the Dean of the Faculty of Computing at the University of Uyo, leading academic strategy, research collaborations, and curriculum modernization across all five computing departments.",
      "Under her stewardship, the faculty has strengthened industry partnerships, expanded undergraduate research mentorship, and championed hands-on engineering across student-led communities.",
      "### Research & Specialization",
      "- **Soft Computing & Fuzzy Logic:** Designing adaptive decision-support models for complex, uncertain environments.",
      "- **Applied Machine Learning:** Intelligent classification and predictive analytics for regional healthcare and agriculture.",
      "- **Academic Mentorship:** Supervising M.Sc. and Ph.D. candidates while sponsoring undergraduate innovation tracks.",
    ].join("\n\n"),
    quote: "Our commitment is to foster genuine technical capacity, ethical leadership, and impactful innovation.",
    sortOrder: 1,
    isFeaturedHomepage: true,
  },
  {
    fullName: "Dr. Ekemini A. Johnson",
    roleTitle: "Head of Department, Computer Science",
    departmentSlug: "computer-science",
    currentRole: "Associate Professor",
    currentCompany: "University of Uyo",
    bioMarkdown: [
      "## Departmental Stewardship",
      "Dr. Ekemini A. Johnson leads the Department of Computer Science, overseeing undergraduate and postgraduate research in algorithms, distributed systems, and intelligent computing.",
      "### Focus Areas",
      "- **Algorithms & Complexity:** Teaching core theoretical computer science and competitive problem-solving.",
      "- **Distributed Systems:** Guiding final-year research into fault-tolerant campus and cloud services.",
      "- **Curriculum Quality:** Aligning core courses with modern systems engineering practice.",
    ].join("\n\n"),
    quote: "Strong theoretical foundations remain the surest multiplier for long-term engineering impact.",
    sortOrder: 2,
  },
  {
    fullName: "Dr. Akaninyene U. Obot",
    roleTitle: "Head of Department, Software Engineering",
    departmentSlug: "software-engineering",
    currentRole: "Senior Lecturer",
    currentCompany: "University of Uyo",
    bioMarkdown: [
      "## Engineering Curriculum & Practice",
      "Dr. Akaninyene U. Obot coordinates the Software Engineering programme, with a focus on software architecture, DevOps practices, and industry-aligned capstone engineering.",
      "### Key Initiatives",
      "- **Capstone Standards:** Introducing automated testing, peer code review, and real deployment requirements in 400-level projects.",
      "- **SIWES Industry Links:** Building recurring placement pipelines with Nigerian and remote engineering teams.",
    ].join("\n\n"),
    quote: "We train engineers to ship reliable, maintainable systems that solve real local problems.",
    sortOrder: 3,
  },
  {
    fullName: "Dr. Idara M. Ekpo",
    roleTitle: "Head of Department, Cybersecurity",
    departmentSlug: "cybersecurity",
    currentRole: "Senior Lecturer",
    currentCompany: "University of Uyo",
    bioMarkdown: [
      "## Defensive Security & Forensics",
      "Dr. Idara M. Ekpo heads the Department of Cybersecurity, mentoring students in network defense, digital forensics, and secure systems design.",
      "### Laboratory & Mentorship",
      "- **Campus Security Lab:** Supervising practical packet analysis, vulnerability assessments, and ethical hacking exercises.",
      "- **CTF & Competitions:** Advising UNIUYO cybersecurity teams competing in national Capture The Flag tournaments.",
    ].join("\n\n"),
    quote: "Security is not an afterthought; it is a discipline built into every layer of modern computing.",
    sortOrder: 4,
  },
  {
    fullName: "Dr. Nsikan E. Udoh",
    roleTitle: "Head of Department, Information Systems",
    departmentSlug: "information-systems",
    currentRole: "Senior Lecturer",
    currentCompany: "University of Uyo",
    bioMarkdown: [
      "## Enterprise Systems & Human-Centered Design",
      "Dr. Nsikan E. Udoh leads Information Systems, bridging enterprise architecture, human-computer interaction, and digital governance.",
      "### Research & Teaching",
      "- **Digital Public Infrastructure:** Studying how campus and civil institutions adopt resilient record systems.",
      "- **Usability & Accessibility:** Guiding student teams to design low-friction interfaces for real campus workflows.",
    ].join("\n\n"),
    quote: "Technology succeeds when it is designed around the people and institutions it serves.",
    sortOrder: 5,
  },
  {
    fullName: "Dr. Ekaette B. Inyang",
    roleTitle: "Head of Department, Data Analytics",
    departmentSlug: "data-analytics",
    currentRole: "Senior Lecturer",
    currentCompany: "University of Uyo",
    bioMarkdown: [
      "## Applied Analytics & Data Engineering",
      "Dr. Ekaette B. Inyang directs the Data Analytics department, focusing on statistical learning, data engineering, and applied analytics for public policy and industry.",
      "### Academic Focus",
      "- **Statistical Modeling:** Equipping students to validate assumptions with reproducible quantitative methods.",
      "- **Data Pipelines:** Teaching ETL design, warehousing, and interactive analytical storytelling.",
    ].join("\n\n"),
    quote: "Data literacy empowers our graduates to turn complexity into clear, verifiable decisions.",
    sortOrder: 6,
  },
  {
    fullName: "Mr. Iniobong T. Bassey",
    roleTitle: "Staff Adviser, NACOS UNIUYO",
    departmentSlug: "computer-science",
    currentRole: "Lecturer I & Student Adviser",
    currentCompany: "University of Uyo",
    bioMarkdown: [
      "## Student Community & Mentorship",
      "Mr. Iniobong T. Bassey serves as the Faculty Staff Adviser to NACOS UNIUYO, guiding student leadership, technical communities, and inter-university hackathons.",
      "### Advisory Responsibilities",
      "- **Executive Council Guidance:** Supporting transparent governance, annual tech summits, and freshman orientation.",
      "- **Developer Communities:** Connecting student study groups with alumni mentors and industry speakers.",
    ].join("\n\n"),
    quote: "Student-led communities are where classroom concepts become lifelong craft.",
    sortOrder: 7,
    isFeaturedHomepage: true,
  },
  {
    fullName: "Engr. Utibe S. Akpan",
    roleTitle: "Chief Faculty Technologist",
    departmentSlug: "software-engineering",
    currentRole: "Principal Technologist",
    currentCompany: "University of Uyo",
    bioMarkdown: [
      "## Laboratories & Technical Infrastructure",
      "Engr. Utibe S. Akpan manages the Faculty of Computing laboratories, campus network infrastructure, and hardware prototyping workspaces.",
      "### Lab Operations",
      "- **Hardware & Embedded Labs:** Maintaining microcontroller kits, networking racks, and workstation clusters for coursework.",
      "- **Practical Sessions:** Assisting students during laboratory assessments and capstone hardware builds.",
    ].join("\n\n"),
    quote: "Hands-on lab access turns curiosity into practical engineering confidence.",
    sortOrder: 8,
  },
];

type AlumniSeed = {
  fullName: string;
  roleTitle: string;
  departmentSlug: string;
  sessionSlug: string;
  honours: string;
  quote: string;
  currentRole: string;
  currentCompany: string;
  bioMarkdown: string;
  sortOrder: number;
  isFeaturedHomepage?: boolean;
};

const alumniSeeds: AlumniSeed[] = [
  {
    fullName: "Aniebiet O. Udo",
    roleTitle: "Valedictorian & Best Graduating Student",
    departmentSlug: "computer-science",
    sessionSlug: "2024-2025",
    honours: "First Class Honours (4.89 CGPA)",
    quote: "Four years of late-night debugging, peer code reviews, and building for the UNIUYO community shaped everything I do today.",
    currentRole: "Software Engineer",
    currentCompany: "Paystack",
    bioMarkdown: [
      "## Academic Journey & Campus Leadership",
      "Aniebiet O. Udo graduated top of the Faculty of Computing class, leading the NACOS Software Development Team and mentoring first-year students in algorithms, data structures, and modern web engineering.",
      "> Consistent curiosity and generous peer mentorship turned every tough semester into a shared victory.",
      "### Notable Contributions at UNIUYO",
      "- **NACOS Software Directorate:** Architected the student portal prototypes and led weekly TypeScript workshops for 200-level and 300-level peers.",
      "- **Capstone Research:** Built a distributed campus attendance and lab scheduling system evaluated with top distinction.",
      "- **Open-Source Advocacy:** Guided over 30 undergraduates through their first merged pull requests during Hacktoberfest.",
      "## Post-Graduation & Mentorship",
      "Now working on payment reliability infrastructure at Paystack, Aniebiet remains an active reviewer for UNIUYO SIWES applicants and annual NACOS hackathon teams.",
    ].join("\n\n"),
    sortOrder: 1,
    isFeaturedHomepage: true,
  },
  {
    fullName: "Mfoniso E. Akpan",
    roleTitle: "Graduating Class · Software Engineering",
    departmentSlug: "software-engineering",
    sessionSlug: "2024-2025",
    honours: "First Class Honours",
    quote: "Shipping real projects during SIWES taught me that empathy for users matters as much as clean architecture.",
    currentRole: "Backend Engineer",
    currentCompany: "Moniepoint",
    bioMarkdown: [
      "## Engineering Craft & Capstone Impact",
      "Mfoniso E. Akpan architected multiple campus utility platforms during her undergraduate studies and represented the University of Uyo at national engineering competitions.",
      "### Highlights & Milestones",
      "- **Backend Systems Lead:** Designed fault-tolerant APIs for student event registration and departmental notice delivery.",
      "- **Women in Computing Mentor:** Co-facilitated weekend backend clinics helping newcomers transition from classroom syntax to deployed services.",
      "## Looking Ahead",
      "At Moniepoint, she builds high-throughput settlement services while mentoring Software Engineering students preparing for their 400-level SIWES placements.",
    ].join("\n\n"),
    sortOrder: 2,
    isFeaturedHomepage: true,
  },
  {
    fullName: "Ubongabasi I. Essien",
    roleTitle: "Graduating Class · Cybersecurity",
    departmentSlug: "cybersecurity",
    sessionSlug: "2024-2025",
    honours: "First Class Honours",
    quote: "The cybersecurity lab sessions gave us the discipline to think like defenders and builders at the same time.",
    currentRole: "Security Analyst",
    currentCompany: "Interswitch",
    bioMarkdown: [
      "## Security Research & CTF Leadership",
      "Ubongabasi I. Essien led the UNIUYO Capture The Flag team and published undergraduate research on lightweight intrusion detection for campus wireless networks.",
      "> Good security engineering begins with understanding how real systems fail under everyday operational pressure.",
      "### Key Achievements",
      "- **Campus Threat Monitor:** Co-engineered a passive 802.11 monitoring grid for detecting rogue access points around faculty wings.",
      "- **Security Clinics:** Organized hands-on Linux hardening, cryptography, and web vulnerability labs for NACOS members.",
      "## Industry Transition",
      "Currently a Security Analyst at Interswitch, Ubongabasi advises the UNIUYO Cybersecurity student guild on blue-team defense and incident response.",
    ].join("\n\n"),
    sortOrder: 3,
  },
  {
    fullName: "Idaraobong C. Etuk",
    roleTitle: "Graduating Class · Data Analytics",
    departmentSlug: "data-analytics",
    sessionSlug: "2024-2025",
    honours: "Second Class Upper · Best Capstone Project",
    quote: "Good data storytelling bridges the gap between raw numbers and decisions people can act on.",
    currentRole: "Data Engineer",
    currentCompany: "Kuda",
    bioMarkdown: [
      "## Data Engineering & Academic Advising Research",
      "Idaraobong C. Etuk built predictive academic advising pipelines for her final-year capstone and facilitated weekly Python data clinics for NACOS members.",
      "### Academic & Community Highlights",
      "- **Best Capstone Award:** Developed an early-warning analytics dashboard to help faculty advisers identify students needing coursework support.",
      "- **Data Clinics:** Taught SQL, pandas, and reproducible notebook workflows to more than 120 computing undergraduates.",
      "## Current Focus",
      "Now a Data Engineer at Kuda, she supports analytical warehousing and volunteers as a capstone reviewer for the Data Analytics department.",
    ].join("\n\n"),
    sortOrder: 4,
  },
  {
    fullName: "Kufreabasi D. Umoren",
    roleTitle: "Graduating Class · Information Systems",
    departmentSlug: "information-systems",
    sessionSlug: "2024-2025",
    honours: "Second Class Upper · NACOS Past President",
    quote: "Leadership in NACOS taught me how to align diverse technical teams around a shared institutional vision.",
    currentRole: "Product Manager",
    currentCompany: "Flutterwave",
    bioMarkdown: [
      "## Institutional Leadership & Product Thinking",
      "Kufreabasi D. Umoren served as NACOS UNIUYO President, spearheading the faculty's annual tech summit and industry mentorship programme.",
      "> Great student institutions outlive any single executive council when processes and documentation are built to last.",
      "### Tenure Highlights",
      "- **Open-Track Initiative:** Championed transparent tracking of student council commitments and departmental project showcases.",
      "- **Industry Partnerships:** Secured SIWES slots and technical workshop sponsorships across five partner technology companies.",
      "## Continuing Engagement",
      "Working as a Product Manager at Flutterwave, Kufreabasi partners with current student leaders on career readiness panels and product design reviews.",
    ].join("\n\n"),
    sortOrder: 5,
  },
  {
    fullName: "Ekemini P. Okon",
    roleTitle: "Graduating Class · Computer Science",
    departmentSlug: "computer-science",
    sessionSlug: "2024-2025",
    honours: "First Class Honours",
    quote: "Every difficult course became manageable once we started studying and building together.",
    currentRole: "Machine Learning Engineer",
    currentCompany: "Andela",
    bioMarkdown: [
      "## Applied AI & Low-Resource Language Research",
      "Ekemini P. Okon focused on natural language processing for low-resource Nigerian languages and co-organized the faculty's AI study group.",
      "### Research & Technical Highlights",
      "- **Ibibio-English Speech & Text Corpus:** Curated clean evaluation datasets with student volunteers for low-resource translation benchmarks.",
      "- **AI Study Group:** Led bi-weekly PyTorch paper reading sessions bridging theory with reproducible code.",
      "## Post-Graduation",
      "As a Machine Learning Engineer through Andela, Ekemini continues collaborating with UNIUYO faculty researchers on localized NLP tooling.",
    ].join("\n\n"),
    sortOrder: 6,
  },
  {
    fullName: "Nsikakabasi J. Udofia",
    roleTitle: "Graduating Class · Software Engineering",
    departmentSlug: "software-engineering",
    sessionSlug: "2024-2025",
    honours: "Second Class Upper · Best Open Source Contributor",
    quote: "Writing documentation and clear tests taught me more about software quality than rushing to ship features.",
    currentRole: "Frontend Systems Engineer",
    currentCompany: "Cowrywise",
    bioMarkdown: [
      "## Design Systems & Accessibility Advocacy",
      "Nsikakabasi J. Udofia led frontend engineering for multiple campus tools, focusing on accessible interfaces that remain fast on low-bandwidth mobile connections.",
      "### Key Contributions",
      "- **Campus UI Kit:** Created reusable accessible form and navigation patterns adopted across student group projects.",
      "- **Frontend Bootcamps:** Mentored 100-level and 200-level students through HTML, CSS, and TypeScript fundamentals.",
    ].join("\n\n"),
    sortOrder: 7,
  },
  {
    fullName: "Iniubong A. Sampson",
    roleTitle: "Graduating Class · Cybersecurity",
    departmentSlug: "cybersecurity",
    sessionSlug: "2024-2025",
    honours: "First Class Honours",
    quote: "Discipline in systems administration is the foundation of every resilient security posture.",
    currentRole: "Cloud Security Engineer",
    currentCompany: "SeamlessHR",
    bioMarkdown: [
      "## Cloud Infrastructure & Zero-Trust Systems",
      "Iniubong A. Sampson specialized in container security and automated compliance checks during his undergraduate studies in Cybersecurity.",
      "### Highlights",
      "- **Lab Infrastructure Automation:** Helped standardize isolated virtual lab environments for departmental forensics coursework.",
      "- **Peer Mentorship:** Guided junior students through networking certifications and Linux administration.",
    ].join("\n\n"),
    sortOrder: 8,
  },
  {
    fullName: "Emediong S. Ikpe",
    roleTitle: "Graduating Class · Information Systems",
    departmentSlug: "information-systems",
    sessionSlug: "2024-2025",
    honours: "First Class Honours",
    quote: "Listening closely to non-technical users always reveals the real problem worth solving.",
    currentRole: "Systems Analyst",
    currentCompany: "Sterling Bank",
    bioMarkdown: [
      "## Workflow Digitization & Campus Operations",
      "Emediong S. Ikpe mapped and digitized student clearance and clinic scheduling workflows as part of her Information Systems research.",
      "### Highlights",
      "- **Service Design Research:** Conducted field interviews across campus administrative offices to eliminate paper bottlenecks.",
      "- **Academic Excellence:** Maintained Dean's List standing across all four academic sessions.",
    ].join("\n\n"),
    sortOrder: 9,
  },
  {
    fullName: "Imaobong N. Etim",
    roleTitle: "Graduating Class · Data Analytics",
    departmentSlug: "data-analytics",
    sessionSlug: "2024-2025",
    honours: "First Class Honours",
    quote: "Clean data hygiene is quiet work, yet it decides whether an entire model can be trusted.",
    currentRole: "Analytics Engineer",
    currentCompany: "PiggyVest",
    bioMarkdown: [
      "## Reproducible Analytics & Civic Datasets",
      "Imaobong N. Etim built open civic energy and campus transit analytics notebooks while mentoring peers in statistical reasoning.",
      "### Highlights",
      "- **Campus Energy Telemetry:** Analyzed facility load profiles to recommend practical power-saving schedules.",
      "- **Community Workshops:** Co-hosted weekend data visualization challenges for computing undergraduates.",
    ].join("\n\n"),
    sortOrder: 10,
  },
];

async function main() {
  await db.delete(project).where(like(project.slug, "seed-%"));
  await db.delete(opportunity).where(like(opportunity.slug, "seed-%"));
  await db.delete(person).where(like(person.slug, "seed-%"));
  await db.delete(platformSetting).where(eq(platformSetting.key, DEANS_MESSAGE_KEY));

  const [users, departments, sessions] = await Promise.all([
    db.select({ id: user.id }).from(user).limit(20),
    db.select({ id: department.id, slug: department.slug }).from(department),
    db.select({ id: schoolSession.id, slug: schoolSession.slug }).from(schoolSession),
  ]);

  if (users.length === 0) throw new Error("No users found. Create at least one user before seeding.");
  if (departments.length === 0) throw new Error("No departments found.");
  if (sessions.length === 0) throw new Error("No school sessions found.");

  const departmentBySlug = new Map(departments.map((d) => [d.slug, d.id]));
  const sessionBySlug = new Map(sessions.map((s) => [s.slug, s.id]));
  const defaultSessionId = sessionBySlug.get("2024-2025") ?? sessions[0].id;

  const projectRows = projectSeeds.map((seed, index) => {
    const departmentId = departmentBySlug.get(seed.departmentSlug);
    if (!departmentId) throw new Error(`Unknown department slug: ${seed.departmentSlug}`);
    const sessionId = seed.sessionSlug ? sessionBySlug.get(seed.sessionSlug) ?? null : null;
    const authorUserId = users[index % users.length].id;
    const slug = `seed-${slugify(seed.title)}`.slice(0, 128);

    return {
      slug,
      title: seed.title,
      tagline: seed.tagline,
      descriptionJson: doc(...seed.description),
      departmentId,
      sessionId,
      category: seed.category,
      courseCode: seed.courseCode ?? null,
      cohortGroupNumber: null,
      teamDisplayName: seed.teamDisplayName ?? null,
      leadContributors: seed.leadContributors,
      status: seed.status,
      rejectionReason: seed.rejectionReason ?? null,
      authorUserId,
      bannerUrl: seed.image,
      bannerPublicId: null,
      galleryUrls: [],
      repoUrl: seed.repoUrl ?? null,
      demoUrl: seed.demoUrl ?? null,
      featured: seed.featured ?? false,
    };
  });

  const opportunityRows = opportunitySeeds.map((seed, index) => {
    const departmentId = seed.departmentSlug ? departmentBySlug.get(seed.departmentSlug) ?? null : null;
    const submittedByUserId = users[index % users.length].id;
    const slug = `seed-${slugify(seed.title)}`.slice(0, 128);

    return {
      slug,
      title: seed.title,
      orgName: seed.orgName,
      orgUrl: seed.orgUrl ?? null,
      orgLogoUrl: seed.image,
      scopeType: seed.scopeType,
      departmentId,
      sessionId: null,
      type: seed.type,
      location: seed.location,
      descriptionJson: buildOpportunityArticle(seed),
      applyUrl: seed.applyUrl,
      hasInternalDetails: seed.hasInternalDetails ?? false,
      deadline: seed.deadline ? new Date(seed.deadline) : null,
      status: seed.status,
      rejectionReason: seed.rejectionReason ?? null,
      submittedByUserId,
    };
  });

  const insertedProjects = await db
    .insert(project)
    .values(projectRows)
    .onConflictDoNothing({ target: project.slug })
    .returning({ id: project.id });

  const insertedOpportunities = await db
    .insert(opportunity)
    .values(opportunityRows)
    .onConflictDoNothing({ target: opportunity.slug })
    .returning({ id: opportunity.id });

  const insertedDeansMessage = await db
    .insert(platformSetting)
    .values({ key: DEANS_MESSAGE_KEY, valueJson: initialDeansMessage })
    .returning({ key: platformSetting.key });

  const rosterPeople = [
    ...staffSeeds.map((seed, index) => ({
      slug: `seed-${slugify(seed.fullName)}`.slice(0, 128),
      fullName: seed.fullName,
      photoUrl: portraitImages[index % portraitImages.length],
      currentRole: seed.currentRole,
      currentCompany: seed.currentCompany,
      bioJson: markdownToRichTextDoc(seed.bioMarkdown),
    })),
    ...alumniSeeds.map((seed, index) => ({
      slug: `seed-${slugify(seed.fullName)}`.slice(0, 128),
      fullName: seed.fullName,
      photoUrl: portraitImages[(staffSeeds.length + index) % portraitImages.length],
      currentRole: seed.currentRole,
      currentCompany: seed.currentCompany,
      bioJson: markdownToRichTextDoc(seed.bioMarkdown),
    })),
  ];

  const personRows = await db
    .insert(person)
    .values(rosterPeople)
    .returning({ id: person.id, slug: person.slug });
  const personBySlug = new Map(personRows.map((p) => [p.slug, p.id]));

  const staffRoleRows = staffSeeds.map((seed) => {
    const slug = `seed-${slugify(seed.fullName)}`.slice(0, 128);
    const personId = personBySlug.get(slug);
    if (!personId) throw new Error(`Missing person record for ${slug}`);
    const departmentId = seed.departmentSlug ? departmentBySlug.get(seed.departmentSlug) ?? null : null;

    return {
      personId,
      sessionId: defaultSessionId,
      departmentId,
      tier: "staff" as const,
      roleTitle: seed.roleTitle,
      honours: null,
      quote: seed.quote,
      sortOrder: seed.sortOrder,
      isFeaturedHomepage: seed.isFeaturedHomepage ?? false,
    };
  });

  const alumniRoleRows = alumniSeeds.map((seed) => {
    const slug = `seed-${slugify(seed.fullName)}`.slice(0, 128);
    const personId = personBySlug.get(slug);
    if (!personId) throw new Error(`Missing person record for ${slug}`);
    const departmentId = departmentBySlug.get(seed.departmentSlug) ?? null;
    const sessionId = sessionBySlug.get(seed.sessionSlug) ?? defaultSessionId;

    return {
      personId,
      sessionId,
      departmentId,
      tier: "alumni" as const,
      roleTitle: seed.roleTitle,
      honours: seed.honours,
      quote: seed.quote,
      sortOrder: seed.sortOrder,
      isFeaturedHomepage: seed.isFeaturedHomepage ?? false,
    };
  });

  const insertedStaffRoles = await db
    .insert(sessionRole)
    .values(staffRoleRows)
    .onConflictDoNothing()
    .returning({ id: sessionRole.id });

  const insertedAlumniRoles = await db
    .insert(sessionRole)
    .values(alumniRoleRows)
    .onConflictDoNothing()
    .returning({ id: sessionRole.id });

  console.log(
    JSON.stringify(
      {
        deansMessageInserted: insertedDeansMessage.length,
        projectsSeeded: projectRows.length,
        projectsInserted: insertedProjects.length,
        opportunitiesSeeded: opportunityRows.length,
        opportunitiesInserted: insertedOpportunities.length,
        staffSeeded: staffRoleRows.length,
        staffInserted: insertedStaffRoles.length,
        alumniSeeded: alumniRoleRows.length,
        alumniInserted: insertedAlumniRoles.length,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
