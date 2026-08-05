import { createYoga, createSchema } from 'graphql-yoga'
import { typeDefs } from '@/lib/graphql/typeDefs'
import { resolvers } from '@/lib/graphql/resolvers'
import { prisma } from '@/lib/prisma'

const yoga = createYoga({
  schema: createSchema({ typeDefs, resolvers }),
  context: () => ({ prisma }),
  graphqlEndpoint: '/api/graphql',
  fetchAPI: { Request, Response },
})

export async function GET(request: Request) {
  return yoga.handleRequest(request, {})
}

export async function POST(request: Request) {
  return yoga.handleRequest(request, {})
}
