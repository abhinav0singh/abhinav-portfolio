export type Tone = "lime" | "blue" | "orange" | "violet";
export type Demo = "fog" | "tax" | "titan" | "ledger";

export type Project = {
  slug: string;
  name: string;
  type: "Product" | "Systems";
  language: string;
  updated: string;
  tone: Tone;
  /** one line for the card */
  summary: string;
  repo: string;
  live?: string;
  walkthrough?: string;
  image?: string;
  stack: string[];
  /** set only when it was not a solo build */
  role?: string;
  problem: string;
  /** what happens, in order, when someone uses it */
  flow: { title: string; body: string }[];
  decisions: { title: string; body: string }[];
  results?: { value: string; label: string }[];
  resultsNote?: string;
  limits: string[];
  demo?: Demo;
};

const github = (name: string) => `https://github.com/abhinav0singh/${name}`;

/** Order here is the order on the page. */
export const projects: Project[] = [
  {
    slug: "fog-mode",
    name: "Fog Mode",
    type: "Product",
    language: "Python",
    updated: "Dec 2026",
    tone: "violet",
    summary: "Changing trains on a foggy night? Fog Mode watches both trains and warns you when the second one is at risk.",
    repo: github("itinerary"),
    live: "https://main.de0ypprt8hses.amplifyapp.com",
    image: "/projects/fog-mode.jpg",
    stack: ["Next.js", "AWS Lambda", "API Gateway", "DynamoDB", "EventBridge", "SNS", "Bedrock", "LightGBM"],
    role: "Team of two with Anshika Mishra. I led data and modelling: the journey dataset, the FARE risk model and the alert replay evaluation.",
    problem: "Winter fog slows trains between Delhi and Patna by hours. If your journey needs two trains, the first one eats your change time and the second leaves without you. Existing apps show one train's status. None of them answer the real question: will I still catch the next one?",
    flow: [
      { title: "You enter two trains", body: "Pick both trains and the station where you change. The form checks direction, running days and the minimum connection time as you type." },
      { title: "Schedulers collect the evidence", body: "EventBridge wakes a poller every 15 minutes for running status and refreshes forecasts every 3 hours. Everything lands in DynamoDB, so no passenger request ever waits on an outside service." },
      { title: "FARE predicts both delays", body: "LightGBM predicts how far each train will drift from its own recent median. The two errors are drawn in pairs, because trains on the same corridor run late together." },
      { title: "The evidence ladder decides what to show", body: "A percentage, a Low / Medium / High band, or just the facts. A horizon only earns the stronger answer if it passed that test on development data." },
      { title: "An alert goes out", body: "A state machine compares fresh evidence with the last alert and emails you through SNS. An unchanged forecast never triggers a second email." },
      { title: "Bedrock explains it", body: "Claude Haiku rewrites the result in plain English or Hindi. Every number is checked against the facts, and a template takes over if one does not match." },
    ],
    decisions: [
      { title: "No percentage until it is earned", body: "No horizon passed the calibration gate, so passengers see a band on the day and facts further out. It is a less flashy screen and an honest one." },
      { title: "Replay instead of guesswork", body: "Nobody archived what a live feed showed at 2 a.m. last January. The replay engine rebuilds it tick by tick and runs the same alert rules as production." },
      { title: "Weather is context, not a feature", body: "Adding fog data did not improve the delay models, so it is shown to the passenger and kept out of the model." },
    ],
    results: [
      { value: "1.1M", label: "train stops kept after checks" },
      { value: "10,551", label: "train pairs covered" },
      { value: "0.158", label: "same-day Brier score, against 0.186 for the best baseline" },
      { value: "328 min", label: "median warning lead in baseline replay" },
    ],
    resultsNote: "All figures are on development data. The frozen final test was never scored.",
    limits: [
      "In the baseline replay, 54.4% of missed connections got no timely warning. A newer alert rule brought that to 29.8% in a normal-feed replay, but it is not live.",
      "At submission the live running-status feed had not delivered a successful production reading, so same-day answers fall back to the day-ahead model.",
      "A day or more ahead, the model is no better than the best baseline, so the app shows facts only.",
    ],
    demo: "fog",
  },
  {
    slug: "taxsaathi",
    name: "TaxSaathi",
    type: "Product",
    language: "JavaScript",
    updated: "Sep 2026",
    tone: "lime",
    summary: "Most tax calculators show a number. This one shows the four walls in the New Regime, where earning more barely pays.",
    repo: github("taxsaathi"),
    live: "https://main.d20j0nwiyvjjou.amplifyapp.com/",
    image: "/projects/taxsaathi.png",
    stack: ["JavaScript", "AWS SAM", "Lambda", "API Gateway", "DynamoDB", "Bedrock", "Amplify"],
    problem: "Under India's New Regime for FY 2026–27, taxable income up to ₹12 lakh pays no tax. Just past that line, marginal relief sends almost every extra rupee to tax until about ₹12.7 lakh. The same thing happens at ₹50 lakh, ₹1 crore and ₹2 crore, where the surcharge rises. A plain calculator gives you the total and leaves that part out.",
    flow: [
      { title: "You describe your income", body: "Fill the form, or type something like “I earn 12 lakhs freelancing” and let it fill itself in." },
      { title: "API Gateway routes the request", body: "Three routes, three Lambda functions. Each is rate limited, and CORS only accepts the live site." },
      { title: "calculate does the maths", body: "Pure JavaScript with no AI, no database and no network calls. It works out both regimes, every surcharge step, marginal relief and cess." },
      { title: "The signals come forward", body: "Which wall are you near? How much 80C room is left? How far is the next slab? What would the same income have paid in FY 2024–25?" },
      { title: "parseIncome and explain use Bedrock", body: "Amazon Nova Lite turns free text into form fields, and phrases answers found in a curated DynamoDB table." },
      { title: "If AI fails, the answer stays", body: "explain returns the reference text it already found. parseIncome sends you to the form. A badge says so on screen." },
    ],
    decisions: [
      { title: "A wall, not a cliff", body: "The first version charged full slab tax the moment you crossed ₹12 lakh. A pre-launch review caught it. Taxable income of ₹12.1 lakh owes ₹10,400 with cess, not over ₹60,000. A later pass found the same mistake at the ₹50 lakh surcharge step, and added the walls above it." },
      { title: "The maths never touches AI", body: "The calculation function has no permission to call Bedrock at all. The separation is enforced by its IAM role, not by good intentions." },
      { title: "The page and the API disagreed", body: "The form sent field names the Lambda did not read, so deductions and freelance income were quietly ignored. One shared contract file and a test against the real handler now stop that." },
      { title: "A fallback you can see", body: "Failures are shown with a badge instead of being hidden, so you always know which kind of answer you got." },
    ],
    results: [
      { value: "120", label: "automated checks" },
      { value: "4 walls", label: "at ₹12L, ₹50L, ₹1Cr and ₹2Cr in the New Regime" },
      { value: "3", label: "Lambda functions, each with least-privilege access" },
    ],
    limits: [
      "Estimates for resident individuals with salary or business income. Not tax advice.",
      "Section 80D is capped at a flat ₹25,000, because the calculator does not ask for age.",
      "The lower surcharge ceiling on capital gains and dividends is not modelled.",
    ],
    demo: "tax",
  },
  {
    slug: "titanserver",
    name: "TitanServer",
    type: "Systems",
    language: "C++",
    updated: "Jul 2026",
    tone: "lime",
    summary: "An HTTP server from scratch in C++17. Load testing found the real bottlenecks and took it from 3,084 to 42,558 requests a second.",
    repo: github("TitanServer"),
    stack: ["C++17", "Winsock", "std::thread", "CMake"],
    problem: "Frameworks hide what a server really does. I wrote one with only the standard library and Winsock, then load tested it. The thread pool I was proud of turned out not to matter. Two things I had never thought about did.",
    flow: [
      { title: "accept() takes a connection", body: "TcpServer owns the accept loop, the socket options and a graceful close." },
      { title: "The thread pool picks it up", body: "One worker per core waits on a shared queue. With keep-alive, a worker stays with its connection until it ends." },
      { title: "HttpParser reads the request", body: "Request line, headers and body, parsed by hand." },
      { title: "HttpHandler checks the cache", body: "Static files come from an O(1) LRU cache when they are hot, and from disk when they are not." },
      { title: "The response goes back", body: "The socket stays open for the next request, with an idle timeout so a quiet client cannot hold a worker forever." },
    ],
    decisions: [
      { title: "Half the requests were failing", body: "Closing a Windows socket with unread data sends a reset, so clients saw errors after a correct response. Shutting down, draining and then closing took errors to zero." },
      { title: "The server was eating the port range", body: "One connection per request left 15,495 sockets in TIME_WAIT after a 15 second test. Keep-alive gave 13.8× the throughput and cut p99 from 6,691 ms to 15 ms." },
      { title: "Then the bottleneck was std::cout", body: "Every worker queued on one flushing log line. Checking the log level before taking the lock made static files 11.5× faster." },
    ],
    results: [
      { value: "13.8×", label: "throughput from keep-alive" },
      { value: "42,558", label: "requests a second at that stage" },
      { value: "15 ms", label: "p99, down from 6,691 ms" },
      { value: "0", label: "errors across 228k requests" },
    ],
    resultsNote: "8-core Windows machine, release build, 8 connections for 15 seconds, median of 3 runs. The load generator ran on the same machine. After the logging fix it reached 59,182 req/s.",
    limits: [
      "One thread per connection: with 8 workers, a ninth keep-alive client waits. Event-driven I/O is the real fix and the next thing I would build.",
      "Windows only, GET only, and no request pipelining.",
      "The LRU cache takes one global lock on every lookup.",
    ],
    demo: "titan",
  },
  {
    slug: "banking-ledger",
    name: "Banking Ledger",
    type: "Systems",
    language: "JavaScript",
    updated: "Aug 2026",
    tone: "orange",
    summary: "A payments backend where balances come from an append-only ledger, and retrying a transfer never moves money twice.",
    repo: github("BankingTransactionSystem"),
    stack: ["Node.js", "Express", "MongoDB", "JWT", "bcrypt"],
    problem: "Networks fail after money moves but before the client hears back. The natural reaction is to retry, and a naive backend pays twice. A balance stored as one editable number can also drift without anyone noticing.",
    flow: [
      { title: "A transfer arrives with a key", body: "The client sends the two accounts, an amount and an idempotency key that identifies this transfer." },
      { title: "The key is looked up", body: "If this transfer has been seen before, the system reports its status instead of running it again." },
      { title: "Accounts are checked", body: "Both accounts must be active, and the sender's balance has to cover the amount." },
      { title: "A MongoDB session opens", body: "The transaction record, the debit and the credit are written together, or not at all." },
      { title: "Balances are derived", body: "Nothing updates a balance field. An aggregation adds up the ledger whenever a balance is needed." },
    ],
    decisions: [
      { title: "The ledger is the truth", body: "Entries are never edited. Every rupee can be traced, and any balance can be recomputed from history." },
      { title: "Retry safely by design", body: "The idempotency key belongs to the transfer, so a double click or a dropped connection cannot create a second debit." },
      { title: "All or nothing", body: "Money movement touches several documents. A session keeps a crash from leaving half a transfer behind." },
    ],
    limits: [
      "Tested by hand with Postman. There is no automated test suite yet.",
      "Transfer endpoints are not rate limited yet.",
    ],
    demo: "ledger",
  },
  {
    slug: "railcache",
    name: "RailCache",
    type: "Product",
    language: "TypeScript",
    updated: "Sep 2026",
    tone: "blue",
    summary: "A map that shows which railway crossings will be closed when you get there, and routes you around the wait.",
    repo: github("rcip-frontend"),
    live: "https://rcip-frontend.vercel.app/",
    image: "/projects/railcache.png",
    stack: ["Next.js 15", "React 19", "Mapbox GL", "Deck.gl", "Zustand", "TanStack Query"],
    problem: "A closed railway gate can cost more time than the detour, and you only find out when you reach it. RailCache is the frontend for a system that predicts closures and plans around them.",
    flow: [
      { title: "The map opens first", body: "20 real Mumbai crossings and the Western, Central and Harbour lines are drawn as one network." },
      { title: "You plan a route", body: "Enter a start and a destination. Route cards compare travel time with the crossings on the way." },
      { title: "Crossings change state", body: "Each marker shows open or closed, and the activity feed explains why a route changed." },
      { title: "You move time forward", body: "The time machine jumps 5, 10 or 15 minutes ahead and redraws the network as it would look then." },
    ],
    decisions: [
      { title: "The map stays outside React", body: "Mapbox is started once and updated through its data sources, so interface changes never rebuild the map." },
      { title: "One store per concern", body: "Map, crossings, routes and timeline each have a small Zustand store, instead of one global one." },
      { title: "Ready for a backend", body: "Every service has a switch between mock and live data, so connecting the API needs no interface changes." },
    ],
    limits: [
      "This is the frontend. Crossing positions are real, but closures, routes and predictions run on mock data until the backend is connected.",
    ],
  },
  {
    slug: "sahara",
    name: "Sahara",
    type: "Product",
    language: "TypeScript",
    updated: "Oct 2026",
    tone: "orange",
    summary: "When heat puts a delivery rider at risk, Sahara guides them to rest, hands over the delivery and makes someone follow up.",
    repo: github("Sahara"),
    live: "https://main.d6hf0wv24qbik.amplifyapp.com",
    walkthrough: "https://main.d6hf0wv24qbik.amplifyapp.com/#walkthrough",
    image: "/projects/sahara.jpg",
    stack: ["Next.js", "Step Functions", "Lambda", "DynamoDB", "EventBridge", "Cognito", "Polly", "CDK"],
    problem: "A temperature warning does not finish the job. Can the rider stop safely? Who takes the delivery? What if they feel unwell, or never reply? Sahara connects those decisions into one workflow.",
    flow: [
      { title: "Detect", body: "Scheduled weather readings, or a clearly labelled simulated heat spike, enter the risk policy." },
      { title: "Decide", body: "Fixed, versioned rules look at the weather and continuous exposure. There is no opaque risk score." },
      { title: "Guide", body: "The rider gets instructions in English and Hindi, a rest location and optional audio from Amazon Polly." },
      { title: "Protect", body: "A break or a missed reply hands the delivery to another rider where possible." },
      { title: "Follow up", body: "Symptoms or silence escalate to a signed-in supervisor. Acknowledging an alert is never treated as medical clearance." },
      { title: "Record", body: "Every action and state change goes into an audit trail." },
    ],
    decisions: [
      { title: "Workflows that wait", body: "Step Functions holds the intervention open while a human decides, and handles the timeout if nobody does." },
      { title: "Roles that mean something", body: "Operator, rider and supervisor actions are authorised separately through Cognito, and a rider's audio is private to them." },
      { title: "No invented success", body: "Missing map tiles or an unfinished follow-up are shown as missing, not as done." },
    ],
    limits: [
      "A simulated, single-hub hackathon prototype. Riders and deliveries are not real.",
      "It does not diagnose, contact emergency services or claim to have prevented harm.",
    ],
  },
  {
    slug: "restaurant-reconciliation",
    name: "Settlement Agent",
    type: "Product",
    language: "Python",
    updated: "Sep 2026",
    tone: "orange",
    summary: "Checks a restaurant's bills against what the payment gateway paid out, and gives a reason for every order that does not match.",
    repo: github("Restaurant-Reconciliation-Agent"),
    stack: ["Python", "SQLite", "FastAPI", "Gemini 2.5 Flash"],
    problem: "My father runs a small restaurant. Every night he compares two totals and shuts the till. Nothing checks them against what the bank paid. UPI payments arrive without an order number, cards arrive minus a fee, and settlements land a day or two late.",
    flow: [
      { title: "Two files go in", body: "The billing export and the settlement export." },
      { title: "Cash is set aside", body: "Cash never reaches a gateway, so counting it as missing would be wrong from the start." },
      { title: "Rules match first", body: "By reference, then by exact amount inside a time window, then by working the fee backwards." },
      { title: "Ambiguity is handled carefully", body: "When two payments fit equally well, the model may only choose from the candidates it was shown. Below 0.70 confidence, a person decides." },
      { title: "Everything else gets a name", body: "Nine categories, from failed-but-marked-paid to duplicate settlement, each with its cost." },
    ],
    decisions: [
      { title: "Rules before the model", body: "A rule is free, instant and auditable. The model only runs where rules cannot decide." },
      { title: "Not guessing is a valid answer", body: "In finance, a flagged unknown beats a confident mistake." },
      { title: "Scored once", body: "The held-out batch was generated before the code was frozen, then scored a single time. Both columns are published." },
    ],
    results: [
      { value: "97.7%", label: "match rate on the held-out batch" },
      { value: "0.856", label: "F1 on finding exceptions" },
      { value: "1,089", label: "records in that batch" },
      { value: "0.016 s", label: "to process them" },
    ],
    resultsNote: "Measured on generated data with 98 injected anomalies. Three of the five targets were missed by 0.01 to 0.03 and are reported as they are.",
    limits: ["There is no email verification or password reset yet."],
  },
  {
    slug: "dayflow-hrms",
    name: "Dayflow HRMS",
    type: "Product",
    language: "TypeScript",
    updated: "Aug 2026",
    tone: "blue",
    summary: "Attendance, leave and payroll in one place, with separate views for employees and admins and live updates between them.",
    repo: github("HR_System"),
    stack: ["Next.js 15", "TypeScript", "Supabase", "Postgres", "Zod", "Claude API"],
    problem: "Attendance, leave and payroll usually live in different tools, so a leave approval means updating several places by hand. Dayflow puts them on one database.",
    flow: [
      { title: "Someone signs in", body: "Supabase Auth handles the login, and the role decides which dashboard opens." },
      { title: "They check in or ask for leave", body: "Route handlers validate every request with Zod before it touches the database." },
      { title: "Postgres stores it", body: "Row-level security sits in the database, not only in the interface." },
      { title: "The other side updates live", body: "Supabase Realtime pushes leave decisions and notifications." },
      { title: "AI summarises", body: "Attendance anomalies and team patterns become a short digest for admins." },
    ],
    decisions: [
      { title: "One managed backend", body: "Database, auth, storage and realtime come from one Supabase project, which kept a hackathon build small." },
      { title: "Security in the database", body: "Row-level security still applies if an interface check is missed." },
      { title: "The design is in the repo", body: "The schema, API contract and workflows are written down next to the code." },
    ],
    limits: ["A hackathon build. There is no public demo to try."],
  },
  {
    slug: "lifequest",
    name: "LifeQuest",
    type: "Product",
    language: "JavaScript",
    updated: "Dec 2026",
    tone: "violet",
    summary: "Press Alt+M anywhere in Windows and your day, week and month open as quests with XP, streaks and ranks.",
    repo: github("solo-leveling-system-for-life"),
    image: "/projects/lifequest.jpg",
    stack: ["JavaScript", "PowerShell", "WebView2"],
    problem: "Planners are easy to abandon. LifeQuest borrows the status window from levelling manhwa, so finishing the day feels like clearing a quest, and it is always one shortcut away.",
    flow: [
      { title: "Alt + M opens the window", body: "It lives in the tray and appears over whatever you are doing." },
      { title: "You add quests by typing", body: "“Gym @7am !a” becomes a 7:00 AM quest at rank A." },
      { title: "Clearing them earns XP", body: "Ranks are worth 10 to 60 XP. After eight quests in a day the rest earn half, so padding the list does not pay." },
      { title: "Habits and goals add up", body: "Weekly targets, monthly milestones, streaks and a level that sits in the title bar." },
      { title: "Everything stays on your PC", body: "One JSON file with daily backups." },
    ],
    decisions: [
      { title: "Local first", body: "No account, no cloud and no telemetry." },
      { title: "XP is recalculated", body: "It comes from your records, so unchecking something takes its XP back." },
      { title: "Nothing extra to install", body: "It uses the PowerShell, .NET and WebView2 that ship with Windows 11." },
    ],
    limits: ["Windows 10 and 11 only.", "Reminders need the app running in the tray."],
  },
  {
    slug: "scout-agent",
    name: "ScoutAgent",
    type: "Systems",
    language: "Python",
    updated: "Aug 2026",
    tone: "blue",
    summary: "Ask for “a young Brazilian striker under €20M” and see the plan, the search and the evidence behind the answer.",
    repo: github("scout-agent"),
    stack: ["Python", "Gemini 2.5 Flash", "FastAPI", "MongoDB Atlas", "Streamlit", "Plotly"],
    problem: "A scouting assistant that returns a single name is hard to trust. ScoutAgent keeps each step visible, so a person can check how it got there.",
    flow: [
      { title: "You ask in plain language", body: "Position, age, budget and style can all be in one sentence." },
      { title: "The planner picks tools", body: "Gemini turns the question into searches, comparisons or a shortlist." },
      { title: "MongoDB returns real players", body: "The tools query the player database. The model does not recall names from memory." },
      { title: "Evidence is compared", body: "Attributes and ratings sit side by side in charts." },
      { title: "You get a recommendation and a trace", body: "The activity view lists the tool calls and the data behind the answer." },
    ],
    decisions: [
      { title: "Tools over memory", body: "Players come from a database query, so an answer can be traced to a record." },
      { title: "Show the trace", body: "The steps are part of the interface, not hidden in a log." },
      { title: "Remember past sessions", body: "Earlier searches and shortlists are stored for later." },
    ],
    limits: ["Built for the Google Agent Development Kit hackathon. There is no public demo to try."],
  },
];

export const findProject = (slug: string) => projects.find((p) => p.slug === slug);
