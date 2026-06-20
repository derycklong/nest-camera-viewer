export type Camera = "Camera" | "Doorbell";

export type Clip = {
  id: string;
  date: string;
  time: string;
  camera: Camera;
  relPath: string;
  sizeBytes: number;
  mtimeMs: number;
};

export type DayMeta = {
  date: string;
  total: number;
  camera: number;
  doorbell: number;
};
