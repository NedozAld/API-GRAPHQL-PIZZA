// Packeges
const { ApolloServer} = require('apollo-server');
const {fileLoader, mergeTypes} = require('merge-graphql-schemas');



// Inicilitation

const typeDefs = mergeTypes(fileLoader(`./type-system/schema.graphql`), { all: true });

const resolvers = require('../resolvers/pizza-resolver');

// Configuration

const server = new ApolloServer({
    typeDefs,
    resolvers
});

server.listen({ port: 4000 }).then(({ url }) => {
    console.log(`Server running on URL ${url}`);
});