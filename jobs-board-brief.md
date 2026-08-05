Act as a Senior Full-Stack Engineer and Next.js expert. I need to build a professional portfolio application that showcases my advanced frontend skills while demonstrating solid full-stack design patterns. 

Project Name: "UK Tech Route: Job & Commute Smart-Planner"
Core Stack: Next.js 15+ (App Router), TypeScript, Tailwind CSS, GraphQL (via graphql-yoga/Apollo), PostgreSQL, and Prisma ORM.

### Context & Goal
The application helps software engineers find tech jobs in London or Birmingham, automatically calculating real-time commute costs and travel times from affordable commuter towns (like Stourbridge or Reading) based on a job's expected hybrid work-from-office frequency. Crucially, it must cross-reference company names against the UK Government Visa Sponsor registry to filter for jobs offering visa sponsorship.

### Technical Requirements & Architecture

1. DATABASE SCHEMA (Prisma/PostgreSQL):
Implement a schema that models the relationships between regions, jobs, companies, and transport data. Ensure appropriate indexing on unique text fields and financial values for maximum efficiency:

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-node"
}

model TechHub {
  id          String   @id @default(uuid())
  name        String   
  city        City     
  lat         Float?
  lng         Float?
  companies   Company[]
  commutes    CommuteRoute[] @relation("DestinationHub")
}

enum City {
  LONDON
  BIRMINGHAM
}

model Company {
  id                String   @id @default(uuid())
  name              String   @unique 
  industry          String?  
  isLicensedSponsor Boolean  @default(false) 
  licenseType       String?  
  techHubId         String
  techHub           TechHub  @relation(fields: [techHubId], references: [id])
  jobs              Job[]
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt

  @@index([name]) 
}

model Job {
  id             String   @id @default(uuid())
  title          String   
  companyId      String
  company        Company  @relation(fields: [companyId], references: [id], onDelete: Cascade)
  salaryMin      Int?     
  salaryMax      Int?
  techStack      String[] 
  isHybrid       Boolean  @default(true)
  officeDaysPerWeek Int   @default(2)
  jobUrl         String
  postedAt       DateTime @default(now())

  @@index([salaryMin]) 
}

model CommuterTown {
  id             String         @id @default(uuid())
  name           String         @unique 
  closestStation String         
  routes         CommuteRoute[] @relation("OriginTown")
}

model CommuteRoute {
  id                String       @id @default(uuid())
  originTownId      String
  originTown        CommuterTown @relation("OriginTown", fields: [originTownId], references: [id], onDelete: Cascade)
  destinationHubId  String
  destinationHub    TechHub      @relation("DestinationHub", fields: [destinationHubId], references: [id], onDelete: Cascade)
  durationMinutes   Int          
  anytimeReturnCost Float        
  flexiSeasonCost   Float?       
  monthlyPassCost   Float?       
}
```

2. BACKEND LAYER (Next.js Internal GraphQL API Route):
Set up an internal Next.js API Route Handler (`src/app/api/graphql/route.ts`) that runs a GraphQL server instance. 
- Provide GraphQL type definitions matching the Prisma data structure.
- Write highly optimized resolvers using Prisma Client to handle advanced querying: filtering jobs by City, filtering specifically for `isLicensedSponsor: true`, and applying a minimum salary threshold filtering option (crucial for UK Skilled Worker visas at £41,700+).

3. FRONTEND UI & INTERACTION (Next.js Components & Tailwind):
Design an exceptional, production-grade user interface:
- **Search Panel:** Dropdown components allowing users to choose an origin "Commuter Town" (e.g., Stourbridge, Reading) and a target "City Hub" (London or Birmingham). Include a toggle switch for "Visa Sponsorship Only" and a filter for "Maximum Travel Time".
- **Dashboard / Job Grid View:** A clean dashboard layout mapping out the jobs returned by the GraphQL query. Each job card should clearly highlight:
  * The Job Title, Company Name, and Salary Range.
  * A custom "Sponsorship Confirmed" badge with an explanatory tooltip if `isLicensedSponsor` is true.
  * A dynamically calculated **Smart Commute Breakdown block** on the card. This block takes the job's `officeDaysPerWeek`, multiplies it by the route’s `anytimeReturnCost` for 4 weeks, and displays the exact customized monthly travel cost (e.g., "£75.20 / mo for 2 days/wk in office").
- Ensure a cohesive color palette, modern dark/light mode execution, mobile-responsive layout, and clean visual anchors.

4. MULTI-BOARD INGESTION PIPELINE (The Strategy Pattern):
Implement the `src/scripts/syncJobs.ts` automated pipeline using an extensible Strategy Design Pattern. 
- Create a strict `JobBoardProvider` interface enforcing a `fetchJobs(cityName: string): Promise<NormalizedJob[]>` contract to handle data normalisation across multiple sources.
- Implement two concrete class providers: `AdzunaProvider` (using ://adzuna.com JSON API) and `ReedProvider` (using standard HTTP Basic Auth on the reed.co.uk API).
- The orchestrator loop must run across all active providers and target cities, map extracted job text down to standard keys (`title`, `companyName`, `salaryMin`, `salaryMax`, `jobUrl`, `description`), and systematically pass values through the `prisma.company.findUnique` cross-referencing logic to confirm UK visa status.
- Ensure comprehensive error boundaries (try/catch blocks) inside each individual provider loop so that a failure or network timeout on one external API does not stall or crash the entire database sync routine.

Generate clean, professional, fully typed TypeScript code for this architectural blueprint across components, API files, and schemas.
