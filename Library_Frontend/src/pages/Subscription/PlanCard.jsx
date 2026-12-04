import { Check } from "@mui/icons-material";
import { formatMoney } from "../../utils/formatMoney";
import { Button } from "@mui/material";

const PlanCard = ({
  plan,
  currentPlanId,
  onChoose,
  subscribingPlanId,
  hasActivePlan,
}) => {
  const isCurrent = plan.id === currentPlanId;
  const isSubscribing = subscribingPlanId === plan.id;
  const blockedByOtherPlan = hasActivePlan && !isCurrent;
  return (
    <div
      className={`bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1
                    overflow-hidden border ${plan.isFeatured ? "border-indigo-500" : "border-gray-200"} flex flex-col h-full`}
    >
      <div className="flex flex-col flex-1 gap-2 p-5">
        <div className="h-6">
          {plan.badgeText && (
            <span className="self-start px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-600 text-white">
              {plan.badgeText}
            </span>
          )}
        </div>
        <h2 className="font-bold text-gray-900 text-xl">{plan.name}</h2>
        <p className="text-sm text-gray-500">{plan.description}</p>
        <div>
          <span className="text-4xl font-extrabold text-gray-900 ">
            {formatMoney(plan.price)}
          </span>
          <span className="text-base text-gray-700">
            {" "}
            / {plan.durationDays} days
          </span>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-700">
          <Check sx={{ fontSize: 18, color: "#047857" }} />{" "}
          {plan.maxBooksAllowed} books at once.
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-700">
          <Check sx={{ fontSize: 18, color: "#047857" }} /> Keep each book{" "}
          {plan.maxDaysPerBook} days.
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-700">
          <Check sx={{ fontSize: 18, color: "#047857" }} />
          Reserve books and join queues.
        </div>

        <div className="mt-auto p-3">
          <Button
            variant={isCurrent ? "outlined" : "contained"}
            fullWidth
            disabled={
              isCurrent || blockedByOtherPlan || subscribingPlanId !== null
            }
            onClick={() => onChoose(plan)}
            sx={{
              textTransform: "none",
              height: "50px",
              fontSize: "16px",
              bgcolor: "#4F46E5",
              "&:hover": { bgcolor: "#4338CA" },
              "&.Mui-disabled": { bgcolor: "#C7D2FE", color: "white" },
            }}
          >
            {isCurrent
              ? "Current Plan"
              : isSubscribing
                ? "Redirecting to payment..."
                : `Choose ${plan.name}`}
          </Button>
          {blockedByOtherPlan && (
            <p className="text-xs text-gray-500 mt-2 text-center">
              You already have an active plan.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlanCard;
