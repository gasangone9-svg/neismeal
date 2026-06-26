const fetch = require("node-fetch");

const NEIS_API_KEY = process.env.NEIS_API_KEY;
const BASE_URL = "https://open.neis.go.kr/hub";

exports.handler = async function (event, context) {
  const { service, ...params } = event.queryStringParameters;

  if (!service) {
    return {
      statusCode: 400,
      body: JSON.stringify({ message: "Service name is required." }),
    };
  }

  const query = new URLSearchParams({
    KEY: NEIS_API_KEY,
    TYPE: "json",
    ...params,
  }).toString();

  try {
    const response = await fetch(`${BASE_URL}/${service}?${query}`);
    if (!response.ok) {
      return { statusCode: response.status, body: response.statusText };
    }
    const data = await response.json();
    return {
      statusCode: 200,
      body: JSON.stringify(data),
      headers: {
        "Content-Type": "application/json",
      },
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ message: "Error fetching data from NEIS API." }),
    };
  }
};
