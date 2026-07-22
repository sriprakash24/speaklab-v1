const KEY = "cp_local_session_id";

/**
 * A single anonymous/local ID that groups all of this student's practice
 * sessions on this device. No auth involved — generated once and stored
 * in localStorage.
 */
export function getLocalSessionId(): string {
  let id = localStorage.getItem(KEY);
  if (!id) {
    id =
      "stu_" +
      Date.now().toString(36) +
      "_" +
      Math.random().toString(36).slice(2, 10);
    localStorage.setItem(KEY, id);
  }
  return id;
}
