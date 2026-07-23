from dataclasses import dataclass
from pathlib import Path
from typing import Iterable, Sequence

import clingo

TIME_MULT = 2
WEEKDAYS = range(1, 6)
DEFAULT_DURATION = 1
MAX_SOLUTIONS = 3

MODEL_PATH = Path(__file__).with_name("timetable.lp")

VIOLATION_DEFINITIONS = (
    (
        "disallowed_day",
        "outside_selected_days",
        3,
        "meeting outside the selected weekdays",
        "meetings outside the selected weekdays",
    ),
    (
        "outside_compact_day",
        "exceeds_maximum_days",
        2,
        "meeting outside the best set of requested campus days",
        "meetings outside the best set of requested campus days",
    ),
    (
        "before_earliest",
        "before_earliest_start",
        1,
        "day containing a meeting before the preferred start time",
        "days containing a meeting before the preferred start time",
    ),
    (
        "after_latest",
        "after_latest_end",
        1,
        "day containing a meeting after the preferred end time",
        "days containing a meeting after the preferred end time",
    ),
)


@dataclass(frozen=True)
class Meeting:
    activity: int
    option: int
    meeting: int
    day: int
    start: int
    duration: int
    code: int
    primary: bool


@dataclass(frozen=True)
class PreferenceViolation:
    code: str
    priority: int
    count: int
    message: str


@dataclass(frozen=True)
class TimetableSolution:
    times: tuple[int, ...]
    options: tuple[int, ...]
    cost: tuple[int, ...]
    violations: tuple[PreferenceViolation, ...]

    @property
    def optimal(self) -> bool:
        return not self.violations


@dataclass(frozen=True)
class TimetableResult:
    solutions: tuple[TimetableSolution, ...]

    @property
    def primary(self) -> TimetableSolution | None:
        return self.solutions[0] if self.solutions else None


@dataclass(frozen=True)
class PreferenceDelta:
    code: str
    priority: int
    before: int
    after: int
    message: str


@dataclass(frozen=True)
class ChoiceExplanation:
    status: str
    reference: TimetableSolution
    forced: TimetableSolution | None
    deltas: tuple[PreferenceDelta, ...]
    conflicting_activities: tuple[int, ...]
    summary: str


@dataclass(frozen=True)
class Problem:
    earliest: int
    latest: int
    gap: int
    allowed_days: tuple[int, ...]
    max_days: int
    meetings: tuple[Meeting, ...]
    option_count: tuple[int, ...]


def _half_hours(value: float) -> int:
    scaled = value * TIME_MULT
    if not float(scaled).is_integer():
        raise ValueError("times and durations must use half-hour increments")
    return int(scaled)


def _read_field(value, camel_case: str, snake_case: str):
    if hasattr(value, camel_case):
        return getattr(value, camel_case)
    return getattr(value, snake_case)


def _normalise_period(
    period, activity: int, next_meeting: int
) -> tuple[list[Meeting], int, int]:
    periods_per_class = int(_read_field(period, "periodsPerClass", "periods_per_class"))
    period_times = list(_read_field(period, "periodTimes", "period_times"))
    durations = list(_read_field(period, "durations", "durations"))

    if periods_per_class <= 0:
        periods_per_class = 1
        durations = [DEFAULT_DURATION]

    values_per_option = periods_per_class * 2
    if not period_times or len(period_times) % values_per_option:
        raise ValueError(
            f"activity {activity} periodTimes must contain complete class alternatives"
        )
    if len(durations) != periods_per_class:
        raise ValueError(
            f"activity {activity} durations must contain one value per period"
        )

    option_count = len(period_times) // values_per_option
    meetings: list[Meeting] = []
    for option in range(option_count):
        offset = option * values_per_option
        for period_index in range(periods_per_class):
            day = int(period_times[offset + period_index * 2])
            start = _half_hours(period_times[offset + period_index * 2 + 1])
            duration = _half_hours(durations[period_index])
            if day not in WEEKDAYS:
                raise ValueError(f"activity {activity} contains invalid weekday {day}")
            if start < 0 or start >= 24 * TIME_MULT:
                raise ValueError(f"activity {activity} contains invalid start time")
            if duration <= 0 or start + duration > 24 * TIME_MULT:
                raise ValueError(f"activity {activity} contains invalid duration")
            meetings.append(
                Meeting(
                    activity=activity,
                    option=option,
                    meeting=next_meeting,
                    day=day,
                    start=start,
                    duration=duration,
                    code=day * 100 + start,
                    primary=period_index == 0,
                )
            )
            next_meeting += 1
    return meetings, option_count, next_meeting


def normalise_request(request) -> Problem:
    if not 0 <= request.start <= request.end <= 24:
        raise ValueError("start and end must describe a valid daily time window")
    if not 0 <= request.gap <= 24:
        raise ValueError("gap must be between 0 and 24 hours")
    if not 1 <= request.maxdays <= len(tuple(WEEKDAYS)):
        raise ValueError("maxdays must be between 1 and 5")

    try:
        allowed_days = tuple(sorted({int(day) for day in request.days}))
    except (TypeError, ValueError) as error:
        raise ValueError("days must contain only weekdays 1 through 5") from error
    if not allowed_days:
        raise ValueError("days must contain at least one weekday")
    if any(day not in WEEKDAYS for day in allowed_days):
        raise ValueError("days must contain only weekdays 1 through 5")

    all_meetings: list[Meeting] = []
    option_counts: list[int] = []
    next_meeting = 0
    period_info = _read_field(request, "periodInfo", "period_info")
    if not period_info:
        raise ValueError("periodInfo must contain at least one activity")
    for activity, period in enumerate(period_info):
        meetings, option_count, next_meeting = _normalise_period(
            period, activity, next_meeting
        )
        all_meetings.extend(meetings)
        option_counts.append(option_count)

    max_days = min(
        max(int(request.maxdays), 0), len(allowed_days), len(tuple(WEEKDAYS))
    )
    return Problem(
        earliest=_half_hours(request.start),
        latest=_half_hours(request.end),
        gap=_half_hours(request.gap),
        allowed_days=allowed_days,
        max_days=max_days,
        meetings=tuple(all_meetings),
        option_count=tuple(option_counts),
    )


def _facts(
    problem: Problem,
    preference_mode: str,
    activities: Iterable[int] | None = None,
) -> str:
    included = (
        set(range(len(problem.option_count))) if activities is None else set(activities)
    )
    lines = [
        f"earliest({problem.earliest}).",
        f"latest({problem.latest}).",
        f"gap({problem.gap}).",
        f"max_days({problem.max_days}).",
        "weekday(1..5).",
        f"{preference_mode}.",
    ]
    lines.extend(f"allowed_day({day})." for day in problem.allowed_days)
    for activity, count in enumerate(problem.option_count):
        if activity not in included:
            continue
        lines.append(f"activity({activity}).")
        lines.extend(f"option({activity},{option})." for option in range(count))
    lines.extend(
        "meeting("
        f"{meeting.activity},{meeting.option},{meeting.meeting},{meeting.day},"
        f"{meeting.start},{meeting.duration},{meeting.code},{int(meeting.primary)}"
        ")."
        for meeting in problem.meetings
        if meeting.activity in included
    )
    return "\n".join(lines)


def _count_symbols(symbols: Iterable[clingo.Symbol], name: str) -> int:
    return sum(1 for symbol in symbols if symbol.name == name)


def _violations(symbols: Sequence[clingo.Symbol]) -> tuple[PreferenceViolation, ...]:
    violations = []
    for predicate, code, priority, singular, plural in VIOLATION_DEFINITIONS:
        count = _count_symbols(symbols, predicate)
        if count:
            violations.append(
                PreferenceViolation(
                    code=code,
                    priority=priority,
                    count=count,
                    message=f"{count} {singular if count == 1 else plural}",
                )
            )
    return tuple(violations)


def _decode(
    problem: Problem, symbols: Sequence[clingo.Symbol], cost: Sequence[int]
) -> TimetableSolution:
    choices = {
        symbol.arguments[0].number: symbol.arguments[1].number
        for symbol in symbols
        if symbol.name == "chosen"
    }
    primary_codes = {
        (meeting.activity, meeting.option): meeting.code
        for meeting in problem.meetings
        if meeting.primary
    }
    options = tuple(choices[activity] for activity in range(len(problem.option_count)))
    times = tuple(
        primary_codes[(activity, option)] for activity, option in enumerate(options)
    )
    return TimetableSolution(
        times=times,
        options=options,
        cost=tuple(cost),
        violations=_violations(symbols),
    )


def _validate_choice(problem: Problem, choice: tuple[int, int]) -> None:
    activity, option = choice
    if activity < 0 or activity >= len(problem.option_count):
        raise ValueError("activity must identify an activity in periodInfo")
    if option < 0 or option >= problem.option_count[activity]:
        raise ValueError("option must identify a class alternative for the activity")


def _solve_problem(
    problem: Problem,
    max_solutions: int = MAX_SOLUTIONS,
    preference_mode: str = "hierarchical",
    forced_choice: tuple[int, int] | None = None,
) -> TimetableResult:
    if max_solutions < 1:
        raise ValueError("max_solutions must be at least 1")
    if preference_mode not in {"hierarchical", "legacy"}:
        raise ValueError("preference_mode must be hierarchical or legacy")
    if forced_choice is not None:
        _validate_choice(problem, forced_choice)

    control = clingo.Control(["0", "--opt-mode=optN", "--seed=0"])
    control.load(str(MODEL_PATH))
    control.add("base", [], _facts(problem, preference_mode))
    if forced_choice is not None:
        activity, option = forced_choice
        control.add("base", [], f":- not chosen({activity},{option}).")
    control.ground([("base", [])])

    solutions: dict[tuple[int, ...], TimetableSolution] = {}

    def on_model(model: clingo.Model) -> bool:
        if model.cost and not model.optimality_proven:
            return True
        symbols = model.symbols(shown=True)
        solution = _decode(problem, symbols, model.cost)
        solutions.setdefault(solution.times, solution)
        return len(solutions) < max_solutions

    result = control.solve(on_model=on_model)
    if not result.satisfiable:
        return TimetableResult(solutions=())

    ordered = tuple(solutions[times] for times in sorted(solutions))
    return TimetableResult(solutions=ordered)


def solve(
    request,
    max_solutions: int = MAX_SOLUTIONS,
    preference_mode: str = "hierarchical",
    forced_choice: tuple[int, int] | None = None,
) -> TimetableResult:
    problem = normalise_request(request)
    return _solve_problem(problem, max_solutions, preference_mode, forced_choice)


def _is_feasible(
    problem: Problem,
    activities: Iterable[int],
    forced_choice: tuple[int, int],
) -> bool:
    _validate_choice(problem, forced_choice)
    included = tuple(sorted(set(activities)))
    if forced_choice[0] not in included:
        raise ValueError("the forced activity must be enabled")

    control = clingo.Control(["1", "--opt-mode=ignore", "--seed=0"])
    control.load(str(MODEL_PATH))
    control.add("base", [], _facts(problem, "hierarchical", included))
    activity, option = forced_choice
    control.add("base", [], f":- not chosen({activity},{option}).")
    control.ground([("base", [])])
    return bool(control.solve().satisfiable)


def _minimal_conflict(
    problem: Problem,
    forced_choice: tuple[int, int],
) -> tuple[int, ...]:
    forced_activity = forced_choice[0]
    conflict = list(range(len(problem.option_count)))
    if _is_feasible(problem, conflict, forced_choice):
        return ()

    for activity in tuple(conflict):
        if activity == forced_activity:
            continue
        candidate = [item for item in conflict if item != activity]
        if not _is_feasible(problem, candidate, forced_choice):
            conflict = candidate

    return tuple(activity for activity in conflict if activity != forced_activity)


def _violation_counts(solution: TimetableSolution) -> dict[str, int]:
    return {violation.code: violation.count for violation in solution.violations}


def _preference_deltas(
    reference: TimetableSolution,
    forced: TimetableSolution,
) -> tuple[PreferenceDelta, ...]:
    definitions = {
        code: (priority, singular, plural)
        for _, code, priority, singular, plural in VIOLATION_DEFINITIONS
    }
    before = _violation_counts(reference)
    after = _violation_counts(forced)
    deltas = []
    for code, (priority, singular, plural) in sorted(
        definitions.items(), key=lambda item: (-item[1][0], item[0])
    ):
        before_count = before.get(code, 0)
        after_count = after.get(code, 0)
        if before_count == after_count:
            continue
        change = after_count - before_count
        direction = "more" if change > 0 else "fewer"
        description = singular if abs(change) == 1 else plural
        deltas.append(
            PreferenceDelta(
                code=code,
                priority=priority,
                before=before_count,
                after=after_count,
                message=f"{abs(change)} {direction} {description}",
            )
        )
    return tuple(deltas)


def explain_choice(request, activity: int, option: int) -> ChoiceExplanation:
    problem = normalise_request(request)
    choice = (activity, option)
    _validate_choice(problem, choice)

    reference = _solve_problem(problem, max_solutions=1).primary
    if reference is None:
        raise ValueError("cannot explain a choice when no timetable is feasible")

    if reference.options[activity] == option:
        return ChoiceExplanation(
            status="selected",
            reference=reference,
            forced=reference,
            deltas=(),
            conflicting_activities=(),
            summary="This class is selected in the reference timetable.",
        )

    forced = _solve_problem(problem, max_solutions=1, forced_choice=choice).primary
    if forced is None:
        conflicts = _minimal_conflict(problem, choice)
        return ChoiceExplanation(
            status="infeasible",
            reference=reference,
            forced=None,
            deltas=(),
            conflicting_activities=conflicts,
            summary="No complete clash-free timetable can include this class.",
        )

    deltas = _preference_deltas(reference, forced)
    if forced.cost == reference.cost:
        return ChoiceExplanation(
            status="equally_optimal",
            reference=reference,
            forced=forced,
            deltas=deltas,
            conflicting_activities=(),
            summary="This class has the same preference rank as the reference timetable.",
        )

    if forced.cost < reference.cost:
        raise RuntimeError("forced choice improved the global optimum")

    return ChoiceExplanation(
        status="worse",
        reference=reference,
        forced=forced,
        deltas=deltas,
        conflicting_activities=(),
        summary="This class is feasible, but it has a worse preference rank.",
    )
