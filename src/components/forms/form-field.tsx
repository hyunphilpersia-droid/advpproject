import type { InputHTMLAttributes } from "react";

type FormFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
};

export function FormField({ label, id, className = "", ...props }: FormFieldProps) {
  const fieldId = id ?? props.name;

  return (
    <div className="space-y-2">
      <label htmlFor={fieldId} className="block text-sm font-semibold text-[#344740]">
        {label}
      </label>
      <input
        id={fieldId}
        className={`h-12 w-full rounded-xl border border-[#dce3dd] bg-white px-4 text-sm text-[#17372f] outline-none transition placeholder:text-[#a0aaa4] focus:border-[#43836f] focus:ring-4 focus:ring-[#1e6b55]/10 disabled:bg-[#f4f5f2] ${className}`}
        {...props}
      />
    </div>
  );
}
