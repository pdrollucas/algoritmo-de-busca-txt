const BASE = "/api";

async function request(method, path, body, isFormData = false) {
  const options = {
    method,
    headers: isFormData ? {} : { "Content-Type": "application/json" },
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
  };

  const res = await fetch(`${BASE}${path}`, options);
  const data = await res.json();

  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export const api = {
  getAlgorithms: () => request("GET", "/algorithms"),
  search: (text, pattern, algorithm) => request("POST", "/search", { text, pattern, algorithm }),
  benchmark: (text, pattern) => request("POST", "/benchmark", { text, pattern }),
  benchmarkFile: (file, pattern) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("pattern", pattern);
    return request("POST", "/benchmark/file", fd, true);
  },
  searchFile: (file, pattern, algorithm) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("pattern", pattern);
    fd.append("algorithm", algorithm);
    return request("POST", "/search/file", fd, true);
  },
  step: (text, pattern, algorithm) => request("POST", "/step", { text, pattern, algorithm }),
};
