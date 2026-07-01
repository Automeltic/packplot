import { fetchPackagePackument } from '../utils/npm-registry.js';
import type { PackageInfo, DependencyTree, ResolvedPackage } from './types.js';

export class DependencyResolver {
  private maxDepth: number;
  private visited: Map<string, Set<string>>;
  private resolutionCache: Map<string, ResolvedPackage>;

  constructor(maxDepth = 10) {
    this.maxDepth = maxDepth;
    this.visited = new Map();
    this.resolutionCache = new Map();
  }

  async resolveFromUrl(packageName: string): Promise<ResolvedPackage> {
    const packument = await fetchPackagePackument(packageName);
    return this.resolveFromPackument(packageName, packument);
  }

  async resolveFromPackageJson(
    packageJson: { name: string; version: string; dependencies?: Record<string, string>; devDependencies?: Record<string, string> },
    analysisId: string
  ): Promise<ResolvedPackage> {
    const visitedKey = `${analysisId}:${packageJson.name}`;
    const version = packageJson.version || '0.0.0';

    const root: ResolvedPackage = {
      name: packageJson.name,
      version,
      dependencies: [],
      devDependencies: [],
      isDirect: true,
    };

    this.visited.set(visitedKey, new Set());

    const resolveDeps = async (
      deps: Record<string, string> | undefined,
      isDev: boolean,
      depth: number
    ): Promise<void> => {
      if (!deps || depth > this.maxDepth) return;

      const entries = Object.entries(deps);
      for (const [name, range] of entries) {
        const depKey = `${analysisId}:${name}`;
        const existing = this.visited.get(depKey);

        if (existing && existing.has(version)) {
          continue;
        }

        if (!this.visited.has(depKey)) {
          this.visited.set(depKey, new Set());
        }
        this.visited.get(depKey)!.add(version);

        try {
          const resolved = await this.resolveFromUrl(name);
          resolved.isDirect = true;

          if (isDev) {
            root.devDependencies.push(resolved);
          } else {
            root.dependencies.push(resolved);
          }

          await resolveDeps(
            this.extractDependencies(resolved),
            false,
            depth + 1
          );
        } catch (err) {
          console.warn(`Failed to resolve ${name}: ${err}`);
        }
      }
    };

    if (packageJson.dependencies) {
      await resolveDeps(packageJson.dependencies, false, 0);
    }
    if (packageJson.devDependencies) {
      await resolveDeps(packageJson.devDependencies, true, 0);
    }

    return root;
  }

  private async resolveFromPackument(name: string, packument: unknown): Promise<ResolvedPackage> {
    const cacheKey = `${name}@${packument ? (packument as { version?: string }).version : 'latest'}`;
    if (this.resolutionCache.has(cacheKey)) {
      return this.resolutionCache.get(cacheKey)!;
    }

    const p = packument as {
      name?: string;
      version?: string;
      description?: string;
      license?: string;
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };

    const resolved: ResolvedPackage = {
      name: p.name || name,
      version: p.version || '0.0.0',
      description: p.description || '',
      license: p.license || '',
      dependencies: [],
      devDependencies: [],
      isDirect: false,
    };

    const resolveNested = async (
      deps: Record<string, string> | undefined,
      isDev: boolean,
      depth: number
    ): Promise<void> => {
      if (!deps || depth > this.maxDepth) return;

      const entries = Object.entries(deps);
      for (const [depName, depRange] of entries) {
        const depCacheKey = `${depName}@${depRange}`;
        if (this.resolutionCache.has(depCacheKey)) {
          const cached = this.resolutionCache.get(depCacheKey)!;
          if (isDev) {
            resolved.devDependencies.push(cached);
          } else {
            resolved.dependencies.push(cached);
          }
          continue;
        }

        try {
          const depPackument = await fetchPackagePackument(depName);
          const depResolved = await this.resolveFromPackument(depName, depPackument);
          this.resolutionCache.set(depCacheKey, depResolved);

          if (isDev) {
            resolved.devDependencies.push(depResolved);
          } else {
            resolved.dependencies.push(depResolved);
          }

          await resolveNested(
            (depPackument as { dependencies?: Record<string, string> })?.dependencies,
            false,
            depth + 1
          );
        } catch {
          console.warn(`Failed to resolve nested dependency ${depName}`);
        }
      }
    };

    if (p.dependencies) {
      await resolveNested(p.dependencies, false, 0);
    }
    if (p.devDependencies) {
      await resolveNested(p.devDependencies, true, 0);
    }

    return resolved;
  }

  private extractDependencies(pkg: ResolvedPackage): Record<string, string> {
    const deps: Record<string, string> = {};
    for (const dep of pkg.dependencies) {
      deps[dep.name] = dep.version;
    }
    return deps;
  }

  clearCache(): void {
    this.resolutionCache.clear();
    this.visited.clear();
  }
}

export const defaultResolver = new DependencyResolver();
