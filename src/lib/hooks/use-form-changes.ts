import { useCallback, useEffect, useRef, useState } from "react";
import { FieldValues, UseFormReturn } from "react-hook-form";

export interface UseFormChangesOptions<T extends FieldValues> {
  form: UseFormReturn<T>;
  originalValues: T | null;
}

export interface FormChangesResult<T> {
  changedFields: Set<string>;
  hasChanges: boolean;
  getChangedValues: () => Partial<T>;
  isFieldChanged: (fieldName: string) => boolean;
  getFieldChangeInfo: (fieldName: string) => {
    isChanged: boolean;
    originalValue: any;
    currentValue: any;
  };
  resetChanges: () => void;
}

/**
 * Custom hook to track form field changes and provide utilities for change management
 */
export function useFormChanges<T extends FieldValues>({
  form,
  originalValues,
}: UseFormChangesOptions<T>): FormChangesResult<T> {
  const [changedFields, setChangedFields] = useState<Set<string>>(new Set());

  // Use a ref to store the previous values to avoid infinite loops
  const previousValuesRef = useRef<T | null>(null);

  // Watch all form values for changes but memoize to prevent infinite loops
  const currentValues = form.watch();

  // Deep compare utility function - now stable
  const deepEqual = useCallback((obj1: any, obj2: any): boolean => {
    if (obj1 === obj2) return true;
    if (obj1 == null || obj2 == null) return obj1 === obj2;
    if (typeof obj1 !== typeof obj2) return false;
    if (typeof obj1 !== "object") return obj1 === obj2;

    const keys1 = Object.keys(obj1);
    const keys2 = Object.keys(obj2);
    if (keys1.length !== keys2.length) return false;

    for (const key of keys1) {
      if (!keys2.includes(key)) return false;
      if (!deepEqual(obj1[key], obj2[key])) return false;
    }
    return true;
  }, []);

  // Update changed fields when form values change - now with stable dependencies
  useEffect(() => {
    if (!originalValues) {
      setChangedFields(new Set());
      return;
    }

    previousValuesRef.current = currentValues;

    const newChangedFields = new Set<string>();

    // Compare each field
    Object.keys(currentValues).forEach((fieldName) => {
      const currentValue = currentValues[fieldName];
      const originalValue = originalValues[fieldName];

      // Skip comparison if both are undefined/null/empty
      if (
        (currentValue === undefined || currentValue === "" || currentValue === null) &&
        (originalValue === undefined || originalValue === "" || originalValue === null)
      ) {
        return;
      }

      if (!deepEqual(currentValue, originalValue)) {
        newChangedFields.add(fieldName);
      }
    });

    // Only update if the changed fields actually changed
    setChangedFields((prevFields) => {
      const prevArray = Array.from(prevFields).sort();
      const newArray = Array.from(newChangedFields).sort();

      if (JSON.stringify(prevArray) !== JSON.stringify(newArray)) {
        return newChangedFields;
      }
      return prevFields;
    });
  }, [currentValues, originalValues, deepEqual]);

  // Get only the changed values
  const getChangedValues = useCallback((): Partial<T> => {
    if (!originalValues) return {};

    const changedValues: Partial<T> = {};

    changedFields.forEach((fieldName) => {
      const currentValue = currentValues[fieldName];
      // Include the field if it has a value or if it was cleared from a previous value
      if (currentValue !== undefined) {
        (changedValues as any)[fieldName] = currentValue;
      }
    });

    return changedValues;
  }, [changedFields, currentValues, originalValues]);

  // Check if a specific field has changed
  const isFieldChanged = useCallback(
    (fieldName: string): boolean => {
      return changedFields.has(fieldName);
    },
    [changedFields],
  );

  // Get detailed change information for a field
  const getFieldChangeInfo = useCallback(
    (fieldName: string) => {
      return {
        isChanged: changedFields.has(fieldName),
        originalValue: originalValues?.[fieldName],
        currentValue: currentValues[fieldName],
      };
    },
    [changedFields, originalValues, currentValues],
  );

  // Reset form to original values
  const resetChanges = useCallback(() => {
    if (originalValues) {
      form.reset(originalValues);
      setChangedFields(new Set());
    }
  }, [originalValues, form]);

  console.log("useFormChanges", {
    changedFields: Array.from(changedFields),
    hasChanges: changedFields.size > 0,
    currentValues,
    originalValues,
    previousValues: previousValuesRef.current,
  });

  return {
    changedFields,
    hasChanges: changedFields.size > 0,
    getChangedValues,
    isFieldChanged,
    getFieldChangeInfo,
    resetChanges,
  };
}
