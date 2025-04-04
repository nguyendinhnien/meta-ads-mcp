"use client";
import React, { useState } from "react";

type Condition = {
    field: string;
    operator: string;
    value: string;
};

type RuleGroup = {
    type: "AND" | "OR";
    conditions: Condition[];
};

const defaultCondition: Condition = {
    field: "CPM",
    operator: "is greater than",
    value: "₫0"
};

const operators = ["is greater than", "is less than", "equals"];
const fields = ["CPM", "Spend", "Unique CTR", "ROAS"];

function RuleBuilder() {
    const [ruleGroups, setRuleGroups] = useState<RuleGroup[]>([
        {
            type: "AND",
            conditions: [defaultCondition]
        }
    ]);

    const handleConditionChange = (groupIndex: number, conditionIndex: number, field: keyof Condition, value: string) => {
        const newRuleGroups = [...ruleGroups];
        newRuleGroups[groupIndex].conditions[conditionIndex][field] = value;
        setRuleGroups(newRuleGroups);
    };

    const handleAddCondition = (groupIndex: number) => {
        const newRuleGroups = [...ruleGroups];
        newRuleGroups[groupIndex].conditions.push({ ...defaultCondition });
        setRuleGroups(newRuleGroups);
    };

    const handleRemoveCondition = (groupIndex: number, conditionIndex: number) => {
        const newRuleGroups = [...ruleGroups];
        newRuleGroups[groupIndex].conditions.splice(conditionIndex, 1);
        setRuleGroups(newRuleGroups);
    };

    const handleAddGroup = () => {
        const newRuleGroups = [...ruleGroups, { type: "AND" as "AND" | "OR", conditions: [defaultCondition] }];
        setRuleGroups(newRuleGroups);
    };

    const handleRemoveGroup = (groupIndex: number) => {
        const newRuleGroups = [...ruleGroups];
        newRuleGroups.splice(groupIndex, 1);
        setRuleGroups(newRuleGroups);
    };

    const handleGroupTypeChange = (groupIndex: number, type: "AND" | "OR") => {
        const newRuleGroups = [...ruleGroups];
        newRuleGroups[groupIndex].type = type;
        setRuleGroups(newRuleGroups);
    };

    const handleSaveConfiguration = () => {
        const ruleGroupsJSON = JSON.stringify(ruleGroups);
        console.log("Rule Groups:", ruleGroupsJSON);
        // Add logic to save the rule groups to the server or state
    };

    return (
        <div className="container mx-auto px-4 py-8">
            <div className="bg-white rounded-lg shadow-md p-6">
                <h1 className="text-2xl font-bold text-gray-800 mb-6">Notification Rule Configuration</h1>

                {ruleGroups.map((group, groupIndex) => (
                    <div key={groupIndex} className="border-l-4 border-blue-500 pl-4 mb-6">
                        <div className="flex items-center justify-between mb-3">
                            <h2 className="text-lg font-semibold text-gray-700">
                                Group {groupIndex + 1} ({group.type})
                            </h2>
                            <select
                                className="border rounded px-2 py-1"
                                value={group.type}
                                onChange={(e) => handleGroupTypeChange(groupIndex, e.target.value as "AND" | "OR")}
                            >
                                <option value="AND">AND</option>
                                <option value="OR">OR</option>
                            </select>
                            <button
                                className="text-red-500 text-sm hover:text-red-700"
                                onClick={() => handleRemoveGroup(groupIndex)}
                            >
                                <i className="fas fa-trash mr-1" /> Remove Group
                            </button>
                        </div>

                        {group.conditions.map((condition, conditionIndex) => (
                            <Condition
                                key={conditionIndex}
                                condition={condition}
                                onChange={(field, value) => handleConditionChange(groupIndex, conditionIndex, field, value)}
                                onRemove={() => handleRemoveCondition(groupIndex, conditionIndex)}
                            />
                        ))}

                        <button
                            className="text-blue-500 text-sm hover:text-blue-700 mt-2"
                            onClick={() => handleAddCondition(groupIndex)}
                        >
                            <i className="fas fa-plus mr-1" /> Add Condition
                        </button>
                    </div>
                ))}

                <button
                    className="text-blue-500 text-sm hover:text-blue-700 mt-4"
                    onClick={handleAddGroup}
                >
                    <i className="fas fa-plus mr-1" /> Add Group
                </button>

                <div className="flex justify-end space-x-3 mt-6">
                    <button className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50">
                        Reset
                    </button>
                    <button
                        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                        onClick={handleSaveConfiguration}
                    >
                        Save Configuration
                    </button>
                </div>
            </div>
        </div>
    );
}

type ConditionProps = {
    condition: Condition;
    onChange: (field: keyof Condition, value: string) => void;
    onRemove: () => void;
};

function Condition({ condition, onChange, onRemove }: ConditionProps) {
    return (
        <div className="bg-gray-50 p-4 rounded-lg mb-3">
            <div className="flex items-center mb-2">
                <select
                    className="border rounded px-2 py-1 mr-2"
                    value={condition.field}
                    onChange={(e) => onChange("field", e.target.value)}
                >
                    {fields.map((f) => (
                        <option key={f}>{f}</option>
                    ))}
                </select>
                <select
                    className="border rounded px-2 py-1 mr-2"
                    value={condition.operator}
                    onChange={(e) => onChange("operator", e.target.value)}
                >
                    {operators.map((op) => (
                        <option key={op}>{op}</option>
                    ))}
                </select>
                <input
                    type="text"
                    className="border rounded px-2 py-1 w-24"
                    value={condition.value}
                    onChange={(e) => onChange("value", e.target.value)}
                />
            </div>
            <button className="text-red-500 text-sm hover:text-red-700" onClick={onRemove}>
                <i className="fas fa-trash mr-1" /> Remove
            </button>
        </div>
    );
}

export default RuleBuilder;
