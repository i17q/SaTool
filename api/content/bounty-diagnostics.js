// Diagnostics for Bounty Lab scenario sources. Never prints scenario content: only ids, names,
// the source tag and problem labels (which name a missing or wrong field, never its value).

export function describeProblems(source, targets, problems) {
  return (problems || []).map((p) => {
    const s = targets?.[p.index];
    return {
      source,
      index: p.index,
      id: typeof p.id === 'string' ? p.id : null,
      name: typeof s?.name === 'string' ? s.name : null,
      problems: p.problems,
    };
  });
}

export function formatProblem(d) {
  return `[bounty-lab] source=${d.source} scenario=${d.id ?? `#${d.index}`} name=${d.name ?? '-'} problems=${d.problems.length}: ${d.problems.join('؛ ')}`;
}

// Which scenarios come from which source, and which environment entries the file overrides.
export function summarizeSources({ envTargets, fileTargets, activeTargets }) {
  const fileIds = new Set((fileTargets || []).map((s) => s?.id));
  const envIds = (envTargets || []).map((s) => s?.id);
  const overridden = envIds.filter((id) => fileIds.has(id));
  const activeFromFile = (activeTargets || []).filter((s) => fileIds.has(s?.id)).length;
  return {
    envCount: envIds.length,
    fileCount: fileIds.size,
    overriddenByFile: overridden.length,
    envOnly: envIds.length - overridden.length,
    activeTotal: (activeTargets || []).length,
    activeFromFile,
  };
}
