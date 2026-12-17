/**
* MyAnimeList API v2 Client
* 
* Handles token exchange, token refresh, and authenticated user requests.
* Docs: https://myanimelist.net/apiconfig/references/api/v2
*/

import {
  MALTokens,
  MALUser,
  MALUserAnimeEntry,
  MALUserAnimeListResponse,
} from "@/types/mal";

export const MAL_BASE_URL = "https://api.myanimelist.net/v2";
export const MAL_TOKEN_URL = "https://myanimelist.net/v1/oauth2/token";

/**
 * Exchanges authorization code from OAuth callback for Access & Refresh tokens.
 * 
 * MAL Token Exchange requirements:
 * POST https://myanimelist.net/v1/oauth2/token
 * Content-Type: application/x-www-form-urlencoded
 * Body params:
 *  - client_id
 *  - client_secret (if configured)
 *  - code
 *  - code_verifier
 *  - grant_type: 'authorization_code'
 *  - redirect_uri (must match the authorize redirect_uri)
 */


export async function exchangeCodeForTokens(params: {
  clientId: string;
  clientSecret?: string;
  code: string;
  codeVerifier: string;
  redirectUri: string;


}): Promise<MALTokens> {
  // TODO: Implement token exchange request using native fetch()

  const body = new URLSearchParams({
    client_id: params.clientId,
    code: params.code,
    code_verifier: params.codeVerifier,
    grant_type: "authorization_code",
    redirect_uri: params.redirectUri,
  });

  if (params.clientSecret) {
    body.set("client_secret", params.clientSecret);
  }

  const response = await fetch(MAL_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });
  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Token exchange failed (${response.status}): ${errorBody}`);
  }
  return (await response.json()) as MALTokens;
}

/**
 * Refreshes an expired access token using the refresh_token.
 */
export async function refreshAccessToken(_params: {
  clientId: string;
  clientSecret?: string;
  refreshToken: string;
}): Promise<MALTokens> {
  // TODO: Implement refresh token request using native fetch()
  throw new Error("Not implemented: refreshAccessToken");
}

/**
 * Fetches the authenticated user's profile and lifetime anime statistics.
 * GET https://api.myanimelist.net/v2/users/@me?fields=anime_statistics
 */
export async function fetchUserProfile(accessToken: string): Promise<MALUser> {
  const url = `${MAL_BASE_URL}/users/@me?fields=anime_statistics`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Failed to fetch user profile (${response.status}): ${errorBody}`);
  }

  return (await response.json()) as MALUser;
}

/**
 * Fetches a paginated page of the user's anime list with status, scores, and genres.
 * GET https://api.myanimelist.net/v2/users/@me/animelist?fields=list_status,genres,mean,num_episodes&limit={limit}&offset={offset}
 */
export async function fetchUserAnimePage(
  accessToken: string,
  limit = 100,
  offset = 0
): Promise<MALUserAnimeListResponse> {
  const url = `${MAL_BASE_URL}/users/@me/animelist?fields=list_status,genres,mean,num_episodes&limit=${limit}&offset=${offset}`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Failed to fetch user anime list (${response.status}): ${errorBody}`);
  }

  return (await response.json()) as MALUserAnimeListResponse;
}

/**
 * Fetches the user's complete anime list across all paginated pages.
 * Loops `fetchUserAnimePage` while `paging.next` is present, up to `maxPages`.
 */
export async function fetchFullUserAnimeList(
  accessToken: string,
  pageSize = 100,
  maxPages = 20
): Promise<MALUserAnimeEntry[]> {
  const allEntries: MALUserAnimeEntry[] = [];
  let offset = 0;
  let pageCount = 0;

  while (pageCount < maxPages) {
    const page = await fetchUserAnimePage(accessToken, pageSize, offset);
    allEntries.push(...page.data);
    pageCount++;

    if (!page.paging?.next) {
      break;
    }

    offset += pageSize;
  }

  return allEntries;
}