import { DataField, ObjectID, Container, DataType, updateEtag, logger, Configs } from "./dyapi.js";
import mysql from 'mysql2/promise';
import { SQLUtility } from "./SqlUtility.js";

export class MySQLContainer extends Container {

    #conn = null;
    numberId = true;
    database = null;
    #tables = [];
    #config = {};
    #tableIdFields = new Map();

    constructor({ host, user, password, port = 3306, database }, numberId = true) {
        super();
        this.numberId = numberId;
        this.#config = {
            host: host,
            user: user,
            password: password,
            port: port,
            database: database,
        };
    }

    registerModelIdField(tablename, IdFieldName) {
        this.#tableIdFields.set(tablename, IdFieldName);
    }

    getModelIdField(tablename) {
        return this.#tableIdFields.has(tablename) ? this.#tableIdFields.get(tablename) : 'id';
    }

    async init() {
        const connect = async () => {
            let connection = await mysql.createConnection(this.#config);
            this.#conn = connection;
            this.database = this.#config.database;
            connection.on('error', (err) => {
                if (err.code === 'PROTOCOL_CONNECTION_LOST') {
                    connect();
                }
            })
        }
        await connect();
        // Query names of tables in this database
        const [rows, _] = await this.#conn.execute({ sql: "SHOW TABLES;", rowsAsArray: true });
        rows.forEach(tbl => {
            this.#tables.push(tbl[0]);
        });
    }

    async getFields(tablename) {
        return (await this.#conn.execute({ sql: `SHOW COLUMNS FROM ${tablename}`, rowsAsArray: true }))[0];
    }

    handleFields(fields, idFieldName) {
        return fields.map(x => {
            if (x == "id") {
                return "_BASE_." + idFieldName;
            } else {
                return "_BASE_." + x;
            }
        });
    }

    /**
     * 设置字段
     * @param {string} tablename - 表名
     * @param {DataField} field - 要设置的字段
     */
    async setField(tablename, field) {
        let IdFieldName = this.getModelIdField(tablename);
        if (this.#tables.indexOf(tablename) == -1) { // Table doesn't exist
            if (this.numberId) {
                await this.#conn.execute(`CREATE TABLE ${tablename} (${IdFieldName} INT PRIMARY KEY AUTO_INCREMENT);`);
            } else {
                await this.#conn.execute(`CREATE TABLE ${tablename} (${IdFieldName} TEXT PRIMARY KEY)`);
            }
            this.#tables.push(tablename);
        }

        let fields = await this.getFields(tablename);
        let target = fields.find(x => x[0] == field.name);
        if (target == null) {
            var sql_type = "";
            switch (field.type) {
                case DataType.Number:
                    sql_type = "INT";
                    break;
                case DataType.Float:
                    sql_type = "REAL";
                    break;
                case DataType.String:
                    sql_type = "TEXT";
                    break;
                case DataType.Date:
                    sql_type = "DATETIME";
                    break;
                case DataType.Object:
                    sql_type = "TEXT"; // XXX: ??
                    break;
            }

            let defaultv = field.defaultvalue;
            if (field.type == DataType.Date) {
                if (defaultv == null) {
                    defaultv = "CURRENT_TIMESTAMP";
                } else {
                    defaultv = field.getDefaultValue();
                }
            }
            if (defaultv == null) {
                await this.#conn.execute(`ALTER TABLE ${tablename} ADD ${field.name} ${sql_type};`);
            } else {
                if (field.type == DataType.String) {
                    defaultv = `"${defaultv}"`;
                }
                await this.#conn.execute(`ALTER TABLE ${tablename} ADD ${field.name} ${sql_type} DEFAULT (${defaultv});`);
            }
            if (field.unique) {
                await this.#conn.execute(`ALTER TABLE ${tablename} ADD UNIQUE (${field.name});`);
            }
        }
    }


    async createMany(table, items) {
        let IdFieldName = this.getModelIdField(table);
        updateEtag();
        let fields = [];
        let questions = "(";
        let values = [];
        for (let item of items) {
            fields = [];
            for (let field in item) {
                if (field == "id") {
                    continue;
                }
                fields.push("`" + SQLUtility.antiSqlInject(field) + "`");
                if (typeof (item[field]) === "object") {
                    if (item[field] instanceof Date) {
                        values.push(new Date(item[field] - item[field].getTimezoneOffset() * 1000 * 60).toISOString().slice(0, 19).replace("T", " "));
                    } else {
                        values.push(JSON.stringify(item[field]));
                    }
                } else {
                    values.push(item[field]);
                }
                questions += "?,";
            }
            questions = questions.slice(0, -1) + "),(";
        }
        questions = questions.slice(0, -2);
        let sql = `INSERT INTO ${SQLUtility.antiSqlInject(table)} (${fields.join(",")}) VALUES ${questions};`;
        await this.#conn.query(sql, values);
        sql = `SELECT ${IdFieldName} FROM ${table} ORDER BY ${IdFieldName} DESC LIMIT ${items.length}`;
        let result = (await this.#conn.execute({ sql: sql, rowsAsArray: true }))[0];
        return result.map(i => i[0]); // id
    }
    /**
     * 创建一个新的记录。
     * @param {string} table - 表名
     * @param {Object} item - 要创建的项目对象
     * @returns {number|string|null} - 返回新创建项目的ID或null
     */
    async create(table, item) {
        let IdFieldName = this.getModelIdField(table);
        updateEtag();
        let fields = [];
        let questions = "";
        let values = [];
        for (let field in item) {
            if (field == "id") {
                continue;
            }
            fields.push("`" + SQLUtility.antiSqlInject(field) + "`");
            if (typeof (item[field]) === "object") {
                if (item[field] instanceof Date) {
                    values.push((new Date(item[field] - item[field].getTimezoneOffset() * 1000 * 60).toISOString()).slice(0, 19).replace("T", " "));
                } else {
                    values.push(JSON.stringify(item[field]));
                }
            } else {
                values.push(item[field]);
            }
            questions += "?,";
        }
        if (!this.numberId) {
            fields.push(`\`${IdFieldName}\``);
            questions += "?,";
            values.push(ObjectID());
        }

        let sql = `INSERT INTO ${SQLUtility.antiSqlInject(table)} (${fields.join(",")}) VALUES (${questions.slice(0, -1)});`;
        await this.#conn.query(sql, values);
        sql = `SELECT ${IdFieldName} FROM ${table} ORDER BY ${IdFieldName} DESC LIMIT 1`;
        let result = (await this.#conn.execute({ sql: sql, rowsAsArray: true }))[0][0];
        return result[0]; // id
    }

    /**
     * 读取表中的记录。
     * @param {string} table - 表名
     * @param {Object} [param] - 查询参数
     * @param {string[]} [param.fields] - 需要返回的字段列表
     * @param {number|string} [param.id] - 记录ID（与filter二选一）
     * @param {Object} [param.filter] - 过滤条件（与ID二选一）
     * @param {string} [param.orderBy] - 排序字段
     * @param {boolean} [param.orderDesc] - 是否降序
     * @param {number} [param.limit] - 返回（单页）结果的个数
     * @param {number} [param.page] - 当前页数(0based)
     * @param {number} [param.offset] - 偏移量
     * @param {number} [param.total] - Out 记录总数
     * @param {number} [param.pages] - Out 总页数
     * @returns {Array} - 包含查询结果的数组
     */
    async read(table, param) {
        let IdFieldName = this.getModelIdField(table);
        let joinsqlsuffix = "";
        let fields = param.fields ? this.handleFields(param.fields, this.getModelIdField(table)).join(",") : "*";
        let pops = [];
        if (param.pops) {
            for (let pop of param.pops) {
                if (Configs.models[pop].container instanceof MySQLContainer) {
                    for (let field of Configs.models[pop].datafields) {
                        fields += `,${Configs.models[pop].tablename}.${field.name} as ${pop}_${field.name} `;
                    }
                }
                joinsqlsuffix += ` LEFT JOIN ${Configs.models[pop].tablename} ON _BASE_.${pop} = ${Configs.models[pop].tablename}.${IdFieldName}`;
                pops.push(pop);
            }
        }
        let values = [];
        let values1 = [];
        let suffix = SQLUtility.genSqlSuffix(param, values, IdFieldName, "_BASE_.");
        let suffixwithoutlimit = SQLUtility.genSqlSuffix(Object.assign({}, param, { limit: null, offset: null }), values1, IdFieldName, "");
        let sql = `SELECT ${fields} FROM ${SQLUtility.antiSqlInject(table)} AS _BASE_ ${joinsqlsuffix} ${suffix};`;
        let result = (await this.#conn.execute({ sql: sql, rowsAsArray: true }, values))[0];
        let total_num = (await this.#conn.execute({ sql: `SELECT COUNT(1) FROM ${SQLUtility.antiSqlInject(table)} ${suffixwithoutlimit};` }, values1))[0][0]["COUNT(1)"];
        param.total = total_num;
        param.pages = Math.ceil(total_num / param.limit);
        let data_fields = param.fields ? param.fields : (await this.getFields(table)).map((f) => f[0]); // 如果调用者未提供，则从数据库中获取元数据

        var data = [];
        result.forEach(x => {
            var single = {}; // 单条数据
            data_fields.forEach((f, i) => {
                if (f == IdFieldName) {
                    single["id"] = x[i];
                } else {
                    for (let p of pops) {
                        if (f.startsWith(p + "_")) {
                            if (single[p + "_pop"]) {
                                single[p + "_pop"][f.slice(p.length + 1)] = x[i];
                            } else {
                                single[p + "_pop"] = { [f.slice(p.length + 1)]: x[i] };
                            }
                            return;
                        }
                    }
                    single[f] = x[i]; // 从数据库中获取的结果复制数据给single
                }
            });
            data.push(single);
        });

        return data;
    }

    /**
         * 更新表中的记录。
         * @param {string} table - 表名
         * @param {Object} [param] - 查询参数
         * @param {number|string} [param.id] - 记录ID（与filter二选一）
         * @param {Object} [param.filter] - 过滤条件（与ID二选一）
         * @param {string} [param.orderBy] - 排序字段
         * @param {boolean} [param.orderDesc] - 是否降序
         * @param {number} [param.limit] -  筛选（单页）结果的个数
         * @param {number} [param.page] - 当前页数
         * @param {number} [param.offset] - 偏移量
         * @param {Object|Function} item - 要更新的数据或更新逻辑函数
         * @returns {number} - 更新的记录数量
         */
    async update(table, param, item) {
        updateEtag();
        param.field = null;
        var sql = `UPDATE ${SQLUtility.antiSqlInject(table)} SET `;
        var values = [];
        if (typeof item == "function") {
            logger.warn("");
            return 0;
        } else {
            for (let k in item) {
                sql += `${SQLUtility.antiSqlInject(k)} = ?,`;
                if (typeof (item[k]) === "object") {
                    if (item[k] instanceof Date) {
                        values.push((new Date(item[k] - item[k].getTimezoneOffset() * 1000 * 60).toISOString()).slice(0, 19).replace("T", " "));
                    } else {
                        values.push(JSON.stringify(item[k]));
                    }
                } else {
                    values.push(item[k]);
                }
            }

            sql = sql.slice(0, -1);
            sql += SQLUtility.genSqlSuffix(param, values, this.getModelIdField(table));
            let result = await this.#conn.query(sql, values);
            return result[0].changedRows;
        }
    }
    /**
     * 删除表中的记录。
     * @param {string} table - 表名
     * @param {Object} [param] - 查询参数
     * @param {number|string} [param.id] - 记录ID（与filter二选一）
     * @param {Object} [param.filter] - 过滤条件（与ID二选一）
     * @param {string} [param.orderBy] - 排序字段
     * @param {boolean} [param.orderDesc] - 是否降序
     * @param {number} [param.limit] -  筛选（单页）结果的个数
     * @param {number} [param.page] - 当前页数
     * @param {number} [param.offset] - 偏移量
     * @returns {number} - 删除的记录数量
     */
    async remove(table, param) {
        updateEtag();
        var sql = `DELETE FROM ${SQLUtility.antiSqlInject(table)}`;
        let values = [];
        sql += SQLUtility.genSqlSuffix(param, values, this.getModelIdField(table));
        let result = await this.#conn.query(sql, values);
        return result[0].affectedRows;
    }

    async rawSQLQuery(sql, values) {
        return await this.#conn.query(sql, values);
    }
}
