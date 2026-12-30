import { defineComponent, h } from 'vue';
import { Button, Pagination, Table } from '@arco-design/web-vue';
import { IconDragDotVertical } from '@arco-design/web-vue/es/icon';

const defaultPageOptions = [5, 10, 20, 50];

const AdminPagination = defineComponent({
    name: 'HuixinAdminPagination',
    props: {
        current: { type: Number, default: 1 },
        total: { type: [Number, String], default: 0 },
        pageSize: { type: Number, default: 10 },
        pageSizeOptions: { type: Array, default: () => defaultPageOptions },
        showPageSize: { type: Boolean, default: true },
        showJumper: Boolean,
        disabled: Boolean
    },
    emits: ['change'],
    setup(props, { emit }) {
        const change = (current, pageSize) => {
            emit('change', { current, pageSize, previous: props.current });
        };

        return () => h(Pagination, {
            current: props.current,
            total: Number(props.total) || 0,
            pageSize: props.pageSize,
            pageSizeOptions: props.pageSizeOptions,
            showPageSize: props.showPageSize,
            showJumper: props.showJumper,
            disabled: props.disabled,
            showTotal: true,
            autoAdjust: false,
            onChange: current => change(current, props.pageSize),
            onPageSizeChange: pageSize => {
                const lastPage = Math.max(1, Math.ceil((Number(props.total) || 0) / pageSize));
                change(Math.min(props.current, lastPage), pageSize);
            }
        });
    }
});

const AdminTable = defineComponent({
    name: 'HuixinAdminTable',
    props: {
        columns: { type: Array, required: true },
        data: { type: Array, default: () => [] },
        rowKey: { type: String, default: 'id' },
        dragSort: String,
        loading: Boolean,
        stripe: Boolean,
        hover: { type: Boolean, default: true },
        tableLayout: String,
        lazyLoad: Boolean,
        pagination: { type: [Boolean, Object], default: false }
    },
    emits: ['drag-sort'],
    setup(props, { slots, emit }) {
        const findRow = (data, row) => data.findIndex(item => item === row || (
            row?.[props.rowKey] != null && item[props.rowKey] === row[props.rowKey]
        ));

        const emitSort = (newData, row, event) => {
            const data = props.data.slice();
            const currentIndex = findRow(data, row);
            const targetIndex = findRow(newData, row);
            if (props.loading || currentIndex < 0 || targetIndex < 0 || currentIndex === targetIndex) {
                return;
            }
            emit('drag-sort', {
                data,
                newData,
                currentIndex,
                targetIndex,
                current: data[currentIndex],
                target: data[targetIndex],
                e: event
            });
        };

        const dragHandle = ({ dragHandle: column }) => [{
            ...column,
            render: row => h(Button, {
                type: 'text',
                size: 'small',
                title: '拖动排序，或按上下方向键',
                'aria-label': '调整行顺序，按上下方向键移动',
                onKeydown: event => {
                    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') {
                        return;
                    }
                    event.preventDefault();
                    const data = props.data.slice();
                    const from = findRow(data, row);
                    const to = from + (event.key === 'ArrowUp' ? -1 : 1);
                    if (from < 0 || to < 0 || to >= data.length) {
                        return;
                    }
                    data.splice(to, 0, ...data.splice(from, 1));
                    emitSort(data, row, event);
                }
            }, { icon: () => h(IconDragDotVertical) })
        }];

        return () => {
            const handle = props.dragSort === 'row-handler';
            const sortColumn = props.columns.find(column => column.colKey === 'drag');
            const columns = props.columns.filter(column => !handle || column !== sortColumn).map(column => {
                const slotName = typeof column.cell === 'string' ? column.cell : column.colKey;
                const cell = slots[slotName];
                const render = cell || typeof column.cell === 'function'
                    ? ({ record, rowIndex }) => {
                        const context = { row: record, rowIndex, col: column };
                        return cell ? cell(context) : column.cell(h, context);
                    }
                    : undefined;
                return {
                    dataIndex: column.colKey,
                    title: column.title,
                    width: Number(column.width) || undefined,
                    minWidth: Number(column.minWidth) || undefined,
                    align: column.align,
                    fixed: column.fixed,
                    ellipsis: column.ellipsis,
                    tooltip: column.ellipsis && !render,
                    render
                };
            });
            const dragWidth = Number(sortColumn?.width) || 64;
            const minWidth = columns.reduce((sum, column) => (
                sum + (column.width || column.minWidth || 110)
            ), handle ? dragWidth : 0);

            return h(Table, {
                columns,
                data: props.data,
                rowKey: props.rowKey,
                loading: props.loading,
                stripe: props.stripe,
                hoverable: props.hover,
                tableLayoutFixed: props.tableLayout === 'fixed',
                scroll: { x: '100%', minWidth },
                scrollbar: false,
                pagination: props.pagination && {
                    showTotal: true,
                    showPageSize: true,
                    pageSizeOptions: defaultPageOptions,
                    ...props.pagination
                },
                draggable: props.dragSort ? {
                    type: handle ? 'handle' : 'row',
                    title: sortColumn?.title || '排序',
                    width: dragWidth
                } : undefined,
                components: handle ? { operations: dragHandle } : undefined,
                onChange: (newData, extra) => {
                    if (extra.type === 'drag') {
                        emitSort(newData, extra.dragTarget);
                    }
                }
            }, { empty: slots.empty });
        };
    }
});

export default function registerTable(app) {
    app.component('ha-table', AdminTable);
    app.component('ha-pagination', AdminPagination);
}
