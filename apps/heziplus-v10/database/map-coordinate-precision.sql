-- 可选的 MySQL 升级脚本，仅适用于插件默认结构。执行前确认目标库、表前缀并备份。
-- 仅提高后续保存的百分比精度，不推断或移动历史节点。旧节点可在后台重新定位。
-- 若实际列已经升级或经过定制，则跳过，避免降低现有精度或覆盖自定义列属性。
SET @map_default_columns = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'idcsmart_addon_idcsmart_huixinyun_map'
      AND COLUMN_NAME IN ('x', 'y')
      AND DATA_TYPE = 'decimal' AND NUMERIC_PRECISION = 10 AND NUMERIC_SCALE = 2
      AND IS_NULLABLE = 'NO' AND COLUMN_DEFAULT IS NULL AND EXTRA = ''
      AND COLUMN_TYPE NOT LIKE '%unsigned%'
      AND COLUMN_COMMENT = IF(COLUMN_NAME = 'x', 'X轴', 'Y轴')
);
SET @map_precision_sql = IF(@map_default_columns = 2,
    'ALTER TABLE `idcsmart_addon_idcsmart_huixinyun_map`
       MODIFY `x` DECIMAL(12,4) NOT NULL COMMENT ''X轴'',
       MODIFY `y` DECIMAL(12,4) NOT NULL COMMENT ''Y轴''',
    'SELECT ''未找到默认结构，已跳过'' AS result');
PREPARE map_precision_change FROM @map_precision_sql;
EXECUTE map_precision_change;
DEALLOCATE PREPARE map_precision_change;
