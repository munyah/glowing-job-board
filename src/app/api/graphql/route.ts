import { createYoga, createSchema } from 'graphql-yoga'
import { typeDefs } from '@/lib/graphql/typeDefs'
import { resolvers } from '@/lib/graphql/resolvers'
import { prisma } from '@/lib/prisma'

const { handleRequest } = createYoga({
  schema: createSchema({ typeDefs, resolvers }),
  context: () => ({ prisma }),
  graphqlEndpoint: '/api/graphql',
  fetchAPI: { Request, Response },
})

export { handleRequest as GET, handleRequest as POST }
