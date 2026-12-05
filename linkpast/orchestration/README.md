# LinkPast reproducible development contract v1

Start here, then read registry.json. This directory is the orchestration pilot, not the live integration or release branch. Existing branches remain untouched.

## Two products
1. Game: original-layout 3D world and usable Android builds.
2. Reusable process library: independently executable, versioned transformation modules. A workflow is not qualified for reuse until a second independent asset passes without hard-coded asset identity.

## Operating cycle
Intake -> identify sources and rights -> define input/output contracts -> perform one bounded experiment -> record evidence and failures -> review -> extract reusable module -> repeat with a different asset -> qualify -> integrate. Do not conflate a visually plausible inference with source truth. Preserve prior artifacts; change only the target scope.

## Agent startup
Read registry.json, this document, relevant run records and task PRs. Check the real branch heads. The coordinator claims a READY task by recording owner, base SHA, dedicated branch, permitted paths and an expiring lease in a registry change. No simultaneous writes to registry without serialized review; GitHub issues are discussions, registry is the task state authority. Dependencies must be verified/merged as appropriate. One owner per task, reviewers distinct from authors where possible. Never force-push stable or integration. Do not change another task's scope. If no claim exists, do not assume assignment. Report tool-access failures.

## Module interface
Each module has an ID, semantic version, typed input/output contract, dependencies, CLI or documented runner, configuration schema, deterministic seed when applicable, supported tool versions, test fixtures, failure modes and a changelog. Separate generic algorithms from per-game adapters, per-asset data and presentation. A version bump is required when behavior changes; breaking contracts increment major version. A clean checkout must be able to rerun the same command with identical authorized inputs. Record nondeterministic tolerances. Never assume that identical input guarantees identical GPU renders.

## Evidence ledger
Create one immutable file per run under linkpast/orchestration/runs/<run-id>.json (template in run-template.json). Record inputs and hashes, module versions, base SHA, tool versions, commands, config, seed, output hashes and links, checks, failed approaches, timing, limitations, and provenance. Avoid embedding private paths, tokens, ROM bytes or unauthorized art. Record nonpublic evidence identifiers and hashes only if safe. Never rewrite historical records; supersede via a new run referencing the old run. Reports of earlier tests are historical claims, not fresh verification. A run can pass synthetic tests while source accuracy remains unknown.

## Acceptance and promotion
planned -> prototype -> implemented -> verified -> qualified. Verified means the relevant tests ran on the identified artifact; qualified requires replication on a distinct asset and documented generalization. Device verification and approval are separate from implementation. Only a reviewer/coordinator promotes after inspecting evidence. A failure must include a falsifiable reason and next smallest experiment. Release records pin commit, dependency versions, artifact hash, actual preview URL and baseline regression result. Keep a rollback reference.

## Public repository boundary
Do not publish ROMs, extracted graphics, proprietary audio, unlicensed models, private credentials, private messages or personal data. Store only authorized code, synthetic fixtures, safe metadata and licensed assets. Source materials remain local/private. Review existing branch contents before publishing any new preview.

## First milestone
Link: local source extraction -> body and equipment frames -> fitted rig -> Blender mesh -> animation -> validated GLB -> existing village adapter -> Android preview. Next: different humanoid, then nonhumanoid, then environment. Do not swap the renderer or rewrite Kakariko before baseline verification. Current blockers and dependencies live in registry.json.

## Tracking
Track project delivery (tasks, approved builds, regressions), capability maturity (modules, versions, contracts, reuse), experiments (attempts and failures), and reproducibility (hashes, commands, evidence). Derive dashboards from these records rather than maintain separate competing trackers. Update the registry and append a run record whenever substantive work changes. This is documentation and a machine-readable contract; automated claims, runners, CI and deployment are not yet implemented.
