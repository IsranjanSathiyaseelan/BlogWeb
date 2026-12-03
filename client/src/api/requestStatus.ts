import { isAxiosError } from "axios";

export function requestStatus(error: unknown) {
  return isAxiosError(error) ? error.response?.status : undefined;
}
