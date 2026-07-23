import logging
from concurrent import futures

import grpc

import autotimetabler_pb2
import autotimetabler_pb2_grpc
import clingo_solver

# the command to compile proto file --> python -m grpc_tools.protoc -I./ --python_out=. --grpc_python_out=. ./autotimetabler.proto


class AutoTimetablerServicer(autotimetabler_pb2_grpc.AutoTimetablerServicer):
    def FindBestTimetable(self, request, context):
        """Finds the best timetable alternatives.

        Args:
            request (request): grpc request message

        Returns:
            AutoTimetableResponse: The primary result and equal-rank alternatives.
        """
        logging.info("Finding a timetable!")
        try:
            result = clingo_solver.solve(request)
        except ValueError as error:
            context.abort(grpc.StatusCode.INVALID_ARGUMENT, str(error))

        primary = result.primary
        if primary is None:
            return autotimetabler_pb2.AutoTimetableResponse(engine="clingo")

        alternatives = [
            autotimetabler_pb2.TimetableSolution(
                times=solution.times,
                optimal=solution.optimal,
                violations=[
                    autotimetabler_pb2.PreferenceViolation(
                        code=violation.code,
                        priority=violation.priority,
                        count=violation.count,
                        message=violation.message,
                    )
                    for violation in solution.violations
                ],
                cost=solution.cost,
                options=solution.options,
            )
            for solution in result.solutions
        ]
        logging.info("Found %d optimal timetable alternatives", len(alternatives))
        return autotimetabler_pb2.AutoTimetableResponse(
            times=primary.times,
            optimal=primary.optimal,
            alternatives=alternatives,
            violations=alternatives[0].violations,
            cost=primary.cost,
            engine="clingo",
        )


def serve():
    server = grpc.server(futures.ThreadPoolExecutor(max_workers=10))
    autotimetabler_pb2_grpc.add_AutoTimetablerServicer_to_server(
        AutoTimetablerServicer(), server
    )
    server.add_insecure_port("[::]:50051")
    server.start()
    logging.info("Server started, listening on port 50051")
    server.wait_for_termination()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    serve()
