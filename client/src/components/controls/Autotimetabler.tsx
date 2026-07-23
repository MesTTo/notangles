import { ArrowDropDown, ArrowDropUp, Close, FlashOn, Info } from '@mui/icons-material';
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  Link,
  ListItem,
  ListItemText,
  MenuItem,
  Popover,
  Slider,
  TextField,
  Typography,
} from '@mui/material';
import { styled } from '@mui/system';
import { TimePicker } from '@mui/x-date-pickers';
import React, { useContext, useEffect, useRef, useState } from 'react';

import getAutoTimetable from '../../api/getAutoTimetable';
import getAutoTimetableExplanation from '../../api/getAutoTimetableExplanation';
import { unknownErrorMessage, weekdaysShort } from '../../constants/timetable';
import { AppContext } from '../../context/AppContext';
import { CourseContext } from '../../context/CourseContext';
import NetworkError from '../../interfaces/NetworkError';
import {
  AutoTimetableRequest,
  AutoTimetableSolution,
  ChoiceExplanation,
  ClassData,
  PeriodInfo,
} from '../../interfaces/Periods';
import { AutotimetableProps } from '../../interfaces/PropTypes';
import { StyledButtonText, StyledControlsButton } from '../../styles/ControlStyles';
import { DropdownButton } from '../../styles/CustomEventStyles';
import { StyledList } from '../../styles/DroppedCardStyles';
import { createDateWithTime } from '../../utils/eventTimes';
import DropdownOption from '../timetable/DropdownOption';

const InfoContainer = styled('div')`
  padding: 10px 0 0 10px;
`;

const StyledIconButton = styled(IconButton)`
  position: absolute;
  right: 10px;
  top: 10px;
`;

const StyledDatePickerLabel = styled(ListItemText)`
  align-self: center;
`;

const ExecuteButton = styled(Button)`
  width: 100%;
  border-radius: 0px 0px 5px 5px;
`;

type ClassMode = 'hybrid' | 'in person' | 'online';

const classesForMode = (activities: ClassData[][], mode: ClassMode) =>
  activities.map((classes) => {
    if (mode === 'hybrid') return classes;

    const hasOnline = classes.some((candidate) =>
      candidate.periods.some((period) => period.locations.length && period.locations[0] === 'Online'),
    );
    if (!hasOnline) return classes;

    return classes.filter((candidate) =>
      candidate.periods.some(
        (period) => period.locations.length && (mode === 'online') === (period.locations[0] === 'Online'),
      ),
    );
  });

const toPeriodInfo = (classes: ClassData[]): PeriodInfo => ({
  periodsPerClass: classes.at(0)?.periods.length ?? 0,
  periodTimes: classes
    .map((candidate) =>
      candidate.periods
        .map((period) => [period.time.day, period.time.start])
        .reduce((left, right) => left.concat(right), []),
    )
    .reduce((left, right) => left.concat(right), []),
  durations: classes.at(0)?.periods.map((period) => period.time.end - period.time.start) ?? [],
});

const Autotimetabler: React.FC<AutotimetableProps> = (props) => {
  const handleSelectClass = (classData: ClassData) => {
    props.handleSelectClass(classData);
  };
  const [daysAtUni, setDaysAtUni] = useState<number>(5);
  // const [friendsInClasses, setFriendsInClasses] = useState<string | null>('off');
  const [breaksBetweenClasses, setBreaksBetweenClasses] = useState<number>(0);
  const [days, setDays] = useState<string[]>(weekdaysShort);
  const [startTime, setStartTime] = useState<Date>(createDateWithTime(9));
  const [endTime, setEndTime] = useState<Date>(createDateWithTime(21));
  const [classMode, setClassMode] = useState<ClassMode>('hybrid');
  const [isOpenInfo, setIsOpenInfo] = useState(false);
  const [isResultsOpen, setIsResultsOpen] = useState(false);
  const [solutions, setSolutions] = useState<AutoTimetableSolution[]>([]);
  const [lastRequest, setLastRequest] = useState<AutoTimetableRequest | null>(null);
  const [canExplain, setCanExplain] = useState(false);
  const [explainActivity, setExplainActivity] = useState(0);
  const [explainOption, setExplainOption] = useState(0);
  const [explanation, setExplanation] = useState<ChoiceExplanation | null>(null);
  const [explanationError, setExplanationError] = useState('');
  const [isExplaining, setIsExplaining] = useState(false);

  // Which element to make the popover stick to
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  // Whether the popover is shown
  const open = Boolean(anchorEl);
  const popoverId = open ? 'simple-popover' : undefined;

  const { setAutoVisibility, setAlertMsg, setErrorVisibility } = useContext(AppContext);
  const { selectedCourses, createdEvents } = useContext(CourseContext);

  const targetActivities = useRef<ClassData[][]>([]);
  const activitiesPerMode = useRef<Record<ClassMode, ClassData[][]>>({
    hybrid: [],
    'in person': [],
    online: [],
  });
  const resultActivities = useRef<ClassData[][]>([]);
  const resultActivityLabels = useRef<string[]>([]);
  const periodInfoPerMode = useRef<Record<ClassMode, PeriodInfo[]>>({ hybrid: [], 'in person': [], online: [] });

  useEffect(() => {
    if (!selectedCourses.length) return;

    targetActivities.current = selectedCourses
      .map((v) =>
        Object.entries(v.activities).filter(
          ([activity, _classes]) => !activity.startsWith('Lecture') && !activity.startsWith('Exam'),
        ),
      )
      .reduce((a, b) => a.concat(b))
      .map(([_activity, classes]) => classes)
      .filter((classes) => classes.some((c) => c.periods.length))
      .map((classes) => classes.filter((c) => c.periods.length));

    activitiesPerMode.current = {
      hybrid: classesForMode(targetActivities.current, 'hybrid'),
      'in person': classesForMode(targetActivities.current, 'in person'),
      online: classesForMode(targetActivities.current, 'online'),
    };
    periodInfoPerMode.current = {
      hybrid: activitiesPerMode.current.hybrid.map(toPeriodInfo),
      'in person': activitiesPerMode.current['in person'].map(toPeriodInfo),
      online: activitiesPerMode.current.online.map(toPeriodInfo),
    };
  }, [selectedCourses]);

  const toggleIsOpenInfo = () => {
    setIsOpenInfo(!isOpenInfo);
  };

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleFormat = (newFormats: string[]) => {
    setDays(newFormats);
  };

  const applySolution = (solution: AutoTimetableSolution) => {
    const activities = resultActivities.current;
    const results = solution.times.slice(0, activities.length);
    const hasExactOptions = solution.options.length >= activities.length;
    const allocatedClasses = results.map((timeAsNum, index) => {
      if (hasExactOptions) {
        return activities[index][solution.options[index]];
      }
      const [day, start] = [Math.floor(timeAsNum / 100), (timeAsNum % 100) / 2];
      return activities[index].find(
        (candidate) =>
          candidate.periods.length &&
          candidate.periods[0].time.day === day &&
          candidate.periods[0].time.start === start,
      );
    });

    if (allocatedClasses.some((allocatedClass) => allocatedClass === undefined)) {
      setErrorVisibility(true);
      setAlertMsg(unknownErrorMessage);
      return;
    }

    allocatedClasses
      .filter((allocatedClass): allocatedClass is ClassData => allocatedClass !== undefined)
      .forEach((allocatedClass) => {
        handleSelectClass(allocatedClass);
      });
    setAutoVisibility(true);
    setAlertMsg(solution.optimal ? 'Success!' : 'Could not satisfy every preference');
    setIsResultsOpen(false);
  };

  const formatSolutionTimes = (solution: AutoTimetableSolution) =>
    solution.times
      .slice(0, resultActivities.current.length)
      .map((timeAsNum) => {
        const day = Math.floor(timeAsNum / 100);
        const start = (timeAsNum % 100) / 2;
        const hour = Math.floor(start);
        const minutes = start === hour ? '00' : '30';
        return `${weekdaysShort[day - 1] ?? 'Unknown'} ${hour.toString()}:${minutes}`;
      })
      .join(', ');

  const classLabel = (candidate: ClassData) => {
    const periods = candidate.periods
      .map((period) => {
        const hour = Math.floor(period.time.start);
        const minutes = period.time.start === hour ? '00' : '30';
        return `${weekdaysShort[period.time.day - 1]} ${hour.toString()}:${minutes}`;
      })
      .join(', ');
    return `${candidate.courseCode} ${candidate.activity}, ${candidate.section || candidate.classNo}, ${periods}`;
  };

  const initialiseExplanationChoice = (nextSolutions: AutoTimetableSolution[], activities: ClassData[][]) => {
    const activity = activities.findIndex((classes) => classes.length > 1);
    if (activity < 0) return;
    const selectedOption = nextSolutions[0]?.options[activity];
    const option = activities[activity].findIndex((_, index) => index !== selectedOption);
    setExplainActivity(activity);
    setExplainOption(option < 0 ? 0 : option);
  };

  const doExplain = async () => {
    if (!lastRequest) return;
    setIsExplaining(true);
    setExplanation(null);
    setExplanationError('');
    try {
      setExplanation(
        await getAutoTimetableExplanation({
          ...lastRequest,
          activity: explainActivity,
          option: explainOption,
        }),
      );
    } catch {
      setExplanationError("Couldn't get explanation");
    } finally {
      setIsExplaining(false);
    }
  };

  const doAuto = async () => {
    if (!selectedCourses.length) return;

    const selectedDays = days.map((v) => (weekdaysShort.indexOf(v) + 1).toString());
    const selectedDaysStr = selectedDays.length ? selectedDays.reduce((a, b) => a + b) : '12345';

    // We treat events as single-period classes with a sole time slot
    const modeActivities = activitiesPerMode.current[classMode];
    const eventPeriods = Object.values(createdEvents);
    const timetableData: AutoTimetableRequest = {
      start: startTime.getHours(),
      end: endTime.getHours(),
      days: selectedDaysStr,
      gap: breaksBetweenClasses,
      maxdays: daysAtUni,
      periodInfoList: [
        ...periodInfoPerMode.current[classMode],
        ...eventPeriods.map(
          (eventPeriod) =>
            ({
              periodsPerClass: 1,
              periodTimes: [eventPeriod.time.day, eventPeriod.time.start],
              durations: [eventPeriod.time.end - eventPeriod.time.start],
            }) as PeriodInfo,
        ),
      ],
    };

    try {
      const response = await getAutoTimetable(timetableData);
      if (!response.alternatives.length) {
        setAutoVisibility(true);
        setAlertMsg('No timetable found');
      } else {
        resultActivities.current = modeActivities;
        resultActivityLabels.current = [
          ...modeActivities.map((classes) => {
            const candidate = classes[0];
            return `${candidate.courseCode} ${candidate.activity}`;
          }),
          ...eventPeriods.map((eventPeriod) => eventPeriod.event.name),
        ];
        setSolutions(response.alternatives);
        setLastRequest(timetableData);
        setCanExplain(response.engine === 'clingo' && response.alternatives[0].options.length >= modeActivities.length);
        setExplanation(null);
        setExplanationError('');
        initialiseExplanationChoice(response.alternatives, modeActivities);
        setIsResultsOpen(true);
      }
    } catch (e) {
      if (e instanceof NetworkError) {
        setAutoVisibility(true);
        setAlertMsg("Couldn't get response");
      } else {
        setErrorVisibility(true);
        setAlertMsg(unknownErrorMessage);
      }
    }

    setAnchorEl(null);
  };

  const explainableActivityIndexes = resultActivities.current
    .map((classes, index) => (classes.length > 1 ? index : -1))
    .filter((index) => index >= 0);
  const explanationCandidates = resultActivities.current[explainActivity] ?? [];
  const selectedExplanationOption = solutions[0]?.options[explainActivity];

  return (
    <StyledControlsButton>
      <DropdownButton disableElevation aria-describedby={popoverId} variant="contained" onClick={handleClick}>
        <StyledButtonText>AUTO-TIMETABLE</StyledButtonText>
        {open ? <ArrowDropUp /> : <ArrowDropDown />}
      </DropdownButton>
      <Popover
        id={popoverId}
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
      >
        <InfoContainer>
          <Button onClick={toggleIsOpenInfo}>
            <Info />
          </Button>
        </InfoContainer>
        <Dialog
          disableScrollLock
          onClose={toggleIsOpenInfo}
          aria-labelledby="customized-dialog-title"
          open={isOpenInfo}
          fullWidth
          maxWidth="xs"
        >
          <DialogContent>
            <DialogContentText>
              <Typography>
                <p>
                  Autotimetabler uses{' '}
                  <Link href="https://potassco.org/clingo/" target="_blank">
                    Clingo
                  </Link>{' '}
                  to select clash-free classes and rank the alternatives against your preferences.
                </p>
                <p>
                  If a course lacks an <code>ONLINE</code> offering, its <code>IN PERSON</code> classes may be scheduled
                  instead, and vice-versa. <em>Currently</em>, the autotimetabler does not schedule certain types of
                  classes like Lectures.
                </p>
                <p>Autotimetabler may lack full support for certain courses.</p>
              </Typography>
              <StyledIconButton aria-label="close" onClick={toggleIsOpenInfo} size="large">
                <Close />
              </StyledIconButton>
            </DialogContentText>
          </DialogContent>
        </Dialog>
        <Dialog
          open={isResultsOpen}
          onClose={() => {
            setIsResultsOpen(false);
          }}
          fullWidth
          maxWidth="sm"
        >
          <DialogTitle>Choose a timetable</DialogTitle>
          <DialogContent>
            <DialogContentText>
              These alternatives have the same best preference rank. Each explanation names the preferences that option
              does not satisfy.
            </DialogContentText>
            {solutions.map((solution, index) => (
              <React.Fragment key={solution.times.join('-')}>
                {index > 0 && <Divider />}
                <Button
                  fullWidth
                  sx={{ alignItems: 'flex-start', flexDirection: 'column', my: 1, textAlign: 'left' }}
                  onClick={() => {
                    applySolution(solution);
                  }}
                >
                  <Typography variant="subtitle1">Option {index + 1}</Typography>
                  <Typography variant="body2">{formatSolutionTimes(solution)}</Typography>
                  <Typography variant="caption">
                    {solution.violations.length
                      ? solution.violations.map((violation) => violation.message).join('. ')
                      : 'All preferences met'}
                  </Typography>
                </Button>
              </React.Fragment>
            ))}
            {canExplain && explainableActivityIndexes.length > 0 && (
              <>
                <Divider sx={{ my: 2 }} />
                <Typography variant="subtitle1">Why not another class?</Typography>
                <DialogContentText>
                  Choose a class to compare it with the best timetable. The solver will re-optimize every other activity
                  around your choice.
                </DialogContentText>
                <TextField
                  select
                  fullWidth
                  margin="dense"
                  label="Activity"
                  value={explainActivity}
                  onChange={(event) => {
                    const activity = Number(event.target.value);
                    const selectedOption = solutions[0]?.options[activity];
                    const option = resultActivities.current[activity].findIndex((_, index) => index !== selectedOption);
                    setExplainActivity(activity);
                    setExplainOption(option < 0 ? 0 : option);
                    setExplanation(null);
                    setExplanationError('');
                  }}
                >
                  {explainableActivityIndexes.map((activity) => (
                    <MenuItem key={activity} value={activity}>
                      {resultActivityLabels.current[activity]}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  fullWidth
                  margin="dense"
                  label="Class"
                  value={explainOption}
                  onChange={(event) => {
                    setExplainOption(Number(event.target.value));
                    setExplanation(null);
                    setExplanationError('');
                  }}
                >
                  {explanationCandidates.map((candidate, option) => (
                    <MenuItem key={candidate.id} value={option} disabled={option === selectedExplanationOption}>
                      {classLabel(candidate)}
                    </MenuItem>
                  ))}
                </TextField>
                <Button
                  variant="outlined"
                  sx={{ my: 1 }}
                  disabled={isExplaining}
                  onClick={() => {
                    void doExplain();
                  }}
                >
                  {isExplaining ? <CircularProgress size={20} /> : 'Explain this class'}
                </Button>
                {explanationError && <Alert severity="error">{explanationError}</Alert>}
                {explanation && (
                  <Alert severity={explanation.status === 'infeasible' ? 'warning' : 'info'}>
                    <Typography variant="body2">{explanation.summary}</Typography>
                    {explanation.conflictingActivities.length > 0 && (
                      <Typography variant="body2">
                        Conflicting activities:{' '}
                        {explanation.conflictingActivities
                          .map(
                            (activity) =>
                              resultActivityLabels.current[activity] ?? `Activity ${(activity + 1).toString()}`,
                          )
                          .join(', ')}
                      </Typography>
                    )}
                    {explanation.deltas.map((delta) => (
                      <Typography key={delta.code} variant="body2">
                        {delta.message}
                      </Typography>
                    ))}
                  </Alert>
                )}
              </>
            )}
          </DialogContent>
          <DialogActions>
            <Button
              onClick={() => {
                setIsResultsOpen(false);
              }}
            >
              Cancel
            </Button>
          </DialogActions>
        </Dialog>
        <StyledList>
          <ListItem>
            <Grid container spacing={0}>
              <Grid item xs={7} container>
                <StyledDatePickerLabel primary="Earliest start time" />
              </Grid>
              <Grid item xs={5}>
                <TimePicker
                  views={['hours']}
                  value={startTime}
                  onChange={(e) => {
                    if (e) setStartTime(e);
                  }}
                />
              </Grid>
            </Grid>
          </ListItem>
          <ListItem>
            <Grid container spacing={0}>
              <Grid item xs={7} container>
                <StyledDatePickerLabel primary="Latest end time" />
              </Grid>
              <Grid item xs={5}>
                <TimePicker
                  views={['hours']}
                  value={endTime}
                  onChange={(e) => {
                    if (e) setEndTime(e);
                  }}
                />
              </Grid>
            </Grid>
          </ListItem>
          <DropdownOption
            optionName="Days"
            optionState={days}
            setOptionState={handleFormat}
            optionChoices={weekdaysShort}
            multiple={true}
            noOff
          />
          <ListItem>
            <Grid container spacing={0}>
              <Grid item xs={8}>
                <ListItemText primary="Breaks between classes" />
              </Grid>
              <Grid item xs={4}>
                <Slider
                  valueLabelDisplay="auto"
                  valueLabelFormat={(e) => e.toString() + ' hr' + (e === 1 ? '' : 's')}
                  step={1}
                  value={breaksBetweenClasses}
                  onChange={(e, v) => {
                    setBreaksBetweenClasses(v as number);
                  }}
                  min={0}
                  max={5}
                />
              </Grid>
            </Grid>
          </ListItem>
          <ListItem>
            <Grid container spacing={0}>
              <Grid item xs={8}>
                <ListItemText primary="Max days of Uni" />
              </Grid>
              <Grid item xs={4}>
                <Slider
                  valueLabelDisplay="auto"
                  step={1}
                  value={daysAtUni}
                  onChange={(e, v) => {
                    setDaysAtUni(v as number);
                  }}
                  min={1}
                  max={5}
                />
              </Grid>
            </Grid>
          </ListItem>
          <DropdownOption
            optionName="Mode"
            optionState={classMode}
            setOptionState={setClassMode}
            optionChoices={['hybrid', 'in person', 'online']}
            noOff
          />
        </StyledList>
        <ExecuteButton
          variant="contained"
          color="primary"
          disableElevation
          onClick={() => {
            void doAuto();
          }}
        >
          <FlashOn />
          GO
        </ExecuteButton>
      </Popover>
    </StyledControlsButton>
  );
};

export default Autotimetabler;
