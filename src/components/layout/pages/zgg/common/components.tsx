
export const Status = ({
  status
}: {
  status: string;
}) => {
  const color = status === "ACTIVE" ? "text-green-500" : status === "PAUSED" ? "text-red-500" : status === "ARCHIVED" ? "text-red-500" : "text-gray-500";

  return (
    <span className={color}>{status}</span>
  );
};
export const Budget = ({
  budget
}: {
  budget: string;
}) => {
  // const color = status === "ACTIVE" ? "text-green-500" : status === "PAUSED" ? "text-red-500" : status === "ARCHIVED" ? "text-red-500" : "text-gray-500";
  const color = "text-blue-700";

  return (
    <span className={color}>{budget}</span>
  );
};
