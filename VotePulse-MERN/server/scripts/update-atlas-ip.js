
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

dotenv.config({
  path: fileURLToPath(
    new URL("../.env.atlas-ip-updater", import.meta.url)
  ),
});

function cleanEnv(value) {
  return value?.trim().replace(/^["']|["']$/g, "") || "";
}

const ATLAS_PROJECT_ID = cleanEnv(process.env.ATLAS_PROJECT_ID);
const ATLAS_CLIENT_ID = cleanEnv(process.env.ATLAS_CLIENT_ID);
const ATLAS_CLIENT_SECRET = cleanEnv(process.env.ATLAS_CLIENT_SECRET);

const BASE_URL = "https://cloud.mongodb.com";
const API_URL = `${BASE_URL}/api/atlas/v2`;

function validateIPv4(ip) {
  const parts = ip.split(".");

  return (
    parts.length === 4 &&
    parts.every(
      (part) =>
        /^\d{1,3}$/.test(part) &&
        Number(part) >= 0 &&
        Number(part) <= 255
    )
  );
}

async function getPublicIP() {
  const response = await fetch(
    "https://api.ipify.org?format=json"
  );

  if (!response.ok) {
    throw new Error("Unable to detect your public IP.");
  }

  const data = await response.json();

  if (!data.ip || !validateIPv4(data.ip)) {
    throw new Error("Invalid public IP address received.");
  }

  return data.ip;
}

async function getAccessToken() {
  const credentials = Buffer.from(
    `${ATLAS_CLIENT_ID}:${ATLAS_CLIENT_SECRET}`,
    "utf8"
  ).toString("base64");

  const response = await fetch(
    `${BASE_URL}/api/oauth/token`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
        "Cache-Control": "no-cache",
      },
      body: "grant_type=client_credentials",
    }
  );

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(
      `Atlas authentication failed: HTTP ${response.status} - ${errorText}`
    );
  }

  const data = await response.json();

  if (!data.access_token) {
    throw new Error("Atlas did not return an access token.");
  }

  return data.access_token;
}

async function updateAtlasIP() {
  // Check credentials
  if (
    !ATLAS_PROJECT_ID ||
    !ATLAS_CLIENT_ID ||
    !ATLAS_CLIENT_SECRET
  ) {
    throw new Error(
      "Missing Atlas updater environment variables."
    );
  }

  if (!/^[a-f0-9]{24}$/i.test(ATLAS_PROJECT_ID)) {
    throw new Error("Invalid Atlas Project ID.");
  }

  if (!ATLAS_CLIENT_ID.startsWith("mdb_sa_id_")) {
    throw new Error("Invalid Service Account Client ID format.");
  }

  if (!ATLAS_CLIENT_SECRET.startsWith("mdb_sa_sk_")) {
    throw new Error("Invalid Service Account Client Secret format.");
  }

  // Detect current public IP
  const ip = await getPublicIP();

  console.log("Detected public IP:", ip);

  // Authenticate with Atlas
  console.log("Authenticating with MongoDB Atlas...");

  const token = await getAccessToken();

  console.log("Atlas authentication successful.");

  // Prepare API request
  const endpoint =
    `${API_URL}/groups/${ATLAS_PROJECT_ID}/accessList`;

  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.atlas.2025-03-12+json",
    "Content-Type": "application/json",
  };

  // Read existing IP access list
  const listResponse = await fetch(endpoint, {
    method: "GET",
    headers,
  });

  if (!listResponse.ok) {
    const errorText = await listResponse.text();

    throw new Error(
      `Unable to read Atlas IP list: HTTP ${listResponse.status} - ${errorText}`
    );
  }

  const listData = await listResponse.json();
  const entries = listData.results ?? [];

  // Check whether this IP already exists
  const existingEntry = entries.find(
    (entry) => entry.ipAddress === ip
  );

  if (existingEntry) {
    console.log(
      "Your current IP is already allowed in Atlas."
    );
    return;
  }

  // Add temporary access for seven days
  const deleteAfterDate = new Date(
    Date.now() + 7 * 24 * 60 * 60 * 1000
  ).toISOString();

  console.log("Adding current IP to Atlas...");

  const addResponse = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify([
      {
        ipAddress: ip,
        comment: "VotePulse automatic Airtel IP update",
        deleteAfterDate,
      },
    ]),
  });

  if (!addResponse.ok) {
    const errorText = await addResponse.text();

    throw new Error(
      `Atlas IP update failed: HTTP ${addResponse.status} - ${errorText}`
    );
  }

  console.log("--------------------------------");
  console.log("SUCCESS: Current IP added to MongoDB Atlas.");
  console.log("IP address:", ip);
  console.log("Temporary access expires in 7 days.");
  console.log("--------------------------------");
}

updateAtlasIP().catch((error) => {
  console.error("\nIP updater failed:");
  console.error(error.message);
  process.exitCode = 1;
});
