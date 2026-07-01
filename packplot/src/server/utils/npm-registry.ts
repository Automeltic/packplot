import fetch from 'node-fetch';

const NPM_REGISTRY = process.env.NPM_REGISTRY_URL || 'https://registry.npmjs.org';

interface Packument {
  name: string;
  version: string;
  description?: string;
  license?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  dist?: {
    tarball: string;
  };
  main?: string;
  exports?: Record<string, unknown>;
}

export async function fetchPackagePackument(packageName: string): Promise<Packument> {
  const url = `${NPM_REGISTRY}/${encodeURIComponent(packageName.replace(/\//g, '%2F'))}`;

  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'PackPlot/1.0.0',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch package ${packageName}: ${response.status} ${response.statusText}`);
  }

  const packument = await response.json() as Packument;
  return packument;
}

export async function fetchPackageTarball(tarballUrl: string): Promise<ArrayBuffer> {
  const response = await fetch(tarballUrl, {
    headers: {
      Accept: 'application/octet-stream',
      'User-Agent': 'PackPlot/1.0.0',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch tarball: ${response.status}`);
  }

  return response.arrayBuffer();
}

export function parsePackageJson(content: string): {
  name: string;
  version: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
} {
  try {
    const pkg = JSON.parse(content);
    return {
      name: pkg.name || 'unknown',
      version: pkg.version || '0.0.0',
      dependencies: pkg.dependencies || {},
      devDependencies: pkg.devDependencies || {},
    };
  } catch {
    throw new Error('Invalid package.json format');
  }
}
