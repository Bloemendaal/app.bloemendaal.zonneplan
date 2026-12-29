import type { AxiosInstance } from "axios";

const NOT_MODIFIED_STATUS = 304;

interface CachedResponse {
	etag: string;
	data: unknown;
}

/**
 * Lives outside the client, because a new client is created for every
 * request. The number of entries is limited by the number of devices, as
 * the dates in the URLs change once a year at most.
 */
const cachedResponses = new Map<string, CachedResponse>();

/**
 * Sends the ETag of the previous response along with each GET request. If
 * nothing has changed, the API answers with an empty 304 and the previous
 * data is returned. That data is shared, so it must not be modified.
 */
export default function useEtagCache(client: AxiosInstance): void {
	client.interceptors.request.use((config) => {
		const cached = cachedResponses.get(client.getUri(config));

		if (config.method === "get" && cached) {
			config.headers.set("If-None-Match", cached.etag);
			config.validateStatus = (status) =>
				status === NOT_MODIFIED_STATUS || (status >= 200 && status < 300);
		}

		return config;
	});

	client.interceptors.response.use((response) => {
		if (response.config.method !== "get") {
			return response;
		}

		const url = client.getUri(response.config);

		if (response.status === NOT_MODIFIED_STATUS) {
			response.data = cachedResponses.get(url)?.data;

			return response;
		}

		const { etag } = response.headers;

		if (typeof etag === "string") {
			cachedResponses.set(url, { etag, data: response.data });
		}

		return response;
	});
}
