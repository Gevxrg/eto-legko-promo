import { Button, DatePicker, Space } from "antd";
import { datePresets } from "../hooks/useTableQuery";
import dayjs from "dayjs";

const { RangePicker } = DatePicker;

interface Props {
    dateFrom?: string;
    dateTo?: string;
    onChange: (dateFrom?: string, dateTo?: string) => void;
}

export function DateRangeFilter({ dateFrom, dateTo, onChange }: Props) {
    const applyPreset = (preset: keyof typeof datePresets) => {
        const { dateFrom, dateTo } = datePresets[preset]();
        onChange(dateFrom, dateTo);
    };

    return (
        <Space wrap>
            <Button size="small" onClick={() => applyPreset("today")}>
                Сегодня
            </Button>
            <Button size="small" onClick={() => applyPreset("last7")}>
                7 дней
            </Button>
            <Button size="small" onClick={() => applyPreset("last30")}>
                30 дней
            </Button>
            <RangePicker
                size="small"
                value={dateFrom && dateTo ? [dayjs(dateFrom), dayjs(dateTo)] : null}
                onChange={(_, dateStrings) => {
                    onChange(dateStrings[0] ? dayjs(dateStrings[0]).startOf("day").format("YYYY-MM-DD HH:mm:ss") : undefined, dateStrings[1] ? dayjs(dateStrings[1]).endOf("day").format("YYYY-MM-DD HH:mm:ss") : undefined);
                }}
            />
            {(dateFrom || dateTo) && (
                <Button size="small" onClick={() => onChange(undefined, undefined)}>
                    Сбросить
                </Button>
            )}
        </Space>
    );
}
