# AGENTS.md

This project serves as a simple alternative to AniList, and all data comes from the [AniList API](https://github.com/AniList/ApiV2-GraphQL-Docs).

## Development

Run `npm run codegen` to generate the GraphQL functions used to query the API. All queries sent to the AniList API should be built with `graphql-codegen` in mind.

## Naming Guidelines

- Dynamic route parameter should be named [id]
