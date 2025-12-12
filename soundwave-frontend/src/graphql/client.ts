// src/graphql/client.ts
import { createClient, cacheExchange, fetchExchange } from "@urql/core";

const client = createClient({
  url: "http://127.0.0.1:8000/graphql/",
  exchanges: [cacheExchange, fetchExchange], // 👈 required in urql v4
  fetchOptions: () => {
    const token = localStorage.getItem("access_token");
    return {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    };
  },
});

export default client;
