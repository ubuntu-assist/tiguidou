import {
  InMemoryCandidateRepository,
  InMemoryConsentRepository,
  InMemoryOtpChallengeRepository,
  InMemoryOtpRequestLog,
  InMemorySessionRepository,
} from "../fakes";
import { describeRepositoryContracts } from "./repositories";

describeRepositoryContracts("in-memory fakes", {
  open: () =>
    Promise.resolve({
      repositories: {
        candidates: new InMemoryCandidateRepository(),
        consents: new InMemoryConsentRepository(),
        challenges: new InMemoryOtpChallengeRepository(),
        requests: new InMemoryOtpRequestLog(),
        sessions: new InMemorySessionRepository(),
      },
      close: () => Promise.resolve(),
    }),
});
