# Clingo autotimetabler

## Decision

Replace the OR-Tools CP-SAT model with Clingo only if the new solver proves a
product advantage while preserving the existing timetable contract.

The existing service chooses one class alternative for each activity. It treats
class clashes and the requested gap as hard constraints. Earliest start, latest
end, selected weekdays, and maximum campus days are weighted preferences. The
service returns the first period's `day * 100 + half-hour slot` value for each
activity.

Clingo fits this finite choice problem directly. One choice rule selects each
class alternative. Integrity constraints reject overlapping meetings. Weak
constraints rank the remaining answer sets. Clingo's Python API exposes model
costs and proven optimal models without shelling out to a subprocess.

The direct encoding also removes a correctness problem in `auto.py`.
`hasConsecutivePeriods` returns true for every two-period class with one
alternative because its comparison range is empty. `reducePeriodInfo` then
merges the periods, even when they occur on different days, and the overlap
model never sees the second meeting. The Clingo model keeps every meeting in an
alternative and rejects clashes against any of them. A fixed regression and
generated grouped-period tests cover that behavior.

Telingo is not part of this design. Telingo unfolds state traces and adds past
and future temporal operators. A NoTangles timetable is one static assignment,
so temporal trace semantics would add machinery without expressing a missing
requirement.

asprin is also excluded from the runtime. It offers useful qualitative
preference relations, but version 3.1.0 fails against the selected Clingo 5.8
Python API. The unreleased 3.1.2 beta branch passes its bundled subset example,
but depending on an unreleased source revision is unnecessary here. The same
preference order is expressed with standard Clingo weak constraints.

asplain is not a runtime dependency. It builds abductive contrastive
explanations from programs annotated with `@removable` and `@addable`
statements. The timetable model has no such hypotheses, and its ranking comes
from weak constraints. asplain also requires Python 3.11 while the deployed
service uses Python 3.10. A future product rule such as "allow moving this
custom event" could be represented in a separate asplain encoding. The current
service keeps its claims tied to the exact production model instead.

## Acceptance matrix

| Claim | Required evidence |
| --- | --- |
| Existing clients remain compatible | The primary result keeps the existing `times` and `optimal` fields and time encoding. |
| Every returned timetable is valid | Property tests prove exactly one alternative per activity, grouped meetings stay together, and no meetings overlap after applying the requested gap. |
| Preferences are deliberate | The ASP encoding assigns named priority levels instead of relying on an undocumented flat Boolean sum. |
| Compromises are explainable | Every violated preference is returned with a stable code, priority, count, and plain message. |
| Rejected classes are explainable | An on-demand forced-choice solve distinguishes a selected class, an equally ranked class, a worse feasible class, and an impossible class. |
| Users get meaningful choice | The solver returns up to three distinct optimal timetables in deterministic order. |
| The replacement is measured | Differential tests compare both solvers over fixed regressions and generated requests. Benchmarks record solve time, memory, and image dependency size. |
| Operations stay simple | The Python gRPC service remains the deployment boundary and uses the supported `clingo` Python package. |

## Preference order

The replacement uses lexicographic priorities. A violation at a higher priority
cannot be traded for any number of lower-priority improvements.

1. Keep meetings on the weekdays selected by the user.
2. Keep the timetable within the requested number of campus days.
3. Keep meetings within the requested daily time window.

Class clashes and the requested gap remain hard constraints.

The response reports whether every preference was satisfied. It also reports
the violations when the best valid timetable requires a compromise. A valid
timetable is not discarded merely because a preference cannot be met.

## Alternatives

Clingo's `optN` mode proves the optimum and enumerates optimal answer sets. The
service deduplicates them by their primary time codes, sorts them
deterministically, and returns at most three. Returning only equally optimal
alternatives keeps the preference explanation valid for every choice.

## Contrastive class explanations

The results dialog lets a user choose a class and ask why the solver did not
select it. The service forces that exact class, re-optimizes every other
activity, and returns one of four statuses:

- `selected` means the reference optimum already contains the class.
- `equally_optimal` means another optimum contains the class at the same
  preference cost.
- `worse` means a complete timetable contains the class, but its lexicographic
  preference cost is higher. The response gives the before and after count for
  every changed preference.
- `infeasible` means no complete clash-free timetable can contain the class.
  The response gives a subset-minimal set of conflicting activities.

The hard-conflict check repeatedly solves reduced instances of the same ASP
model. The returned activity set is unsatisfiable with the requested class, and
removing any one returned activity makes that reduced instance satisfiable. It
is subset-minimal, not guaranteed to have the smallest possible number of
activities.

Contrastive checks run only through `POST /auto/explain`. They do not add work
to ordinary timetable generation.

## Sources

- [Clingo repository and license](https://github.com/potassco/clingo)
- [Clingo 5.8 Python API](https://potassco.org/clingo/python-api/5.8/)
- [Telingo repository and temporal semantics](https://github.com/potassco/telingo)
- [asprin preference framework](https://github.com/potassco/asprin)
- [asplain contrastive explanation tool](https://github.com/potassco/asplain)
- [ASP-Timetable example](https://github.com/Adamouization/ASP-Timetable)
