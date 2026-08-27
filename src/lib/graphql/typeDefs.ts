export const typeDefs = /* GraphQL */ `
  enum City {
    LONDON
    BIRMINGHAM
    MANCHESTER
    LEEDS
    BRISTOL
    EDINBURGH
    OTHER
  }

  enum SortOrder {
    ASC
    DESC
  }

  type TechHub {
    id: ID!
    name: String!
    city: City!
    lat: Float
    lng: Float
  }

  type Company {
    id: ID!
    name: String!
    industry: String
    isLicensedSponsor: Boolean!
    licenseType: String
  }

  type Job {
    id: ID!
    title: String!
    salaryMin: Int
    salaryMax: Int
    techStack: [String!]!
    isHybrid: Boolean!
    officeDaysPerWeek: Int!
    jobUrl: String!
    postedAt: String!
  }

  type CommuterTown {
    id: ID!
    name: String!
    closestStation: String!
  }

  type CommuteRoute {
    id: ID!
    durationMinutes: Int!
    anytimeReturnCost: Float!
    flexiSeasonCost: Float
    monthlyPassCost: Float
  }

  type JobResult {
    job: Job!
    company: Company!
    commute: CommuteRoute
    monthlyCommuteCost: Float
  }

  type JobsPage {
    jobs: [JobResult!]!
    total: Int!
    page: Int!
    pageSize: Int!
  }

  type Query {
    jobs(
      city: City
      sponsorOnly: Boolean
      minSalary: Int
      maxTravelMinutes: Int
      originTownId: ID
      page: Int
      pageSize: Int
      sortOrder: SortOrder
    ): JobsPage!
    commuterTowns: [CommuterTown!]!
    techHubs(city: City): [TechHub!]!
  }
`
