
export class SQLUtility {
    static filterToSQL(key, filter, array, idFieldName, BASE="") {
        if (key == null) {
            let r = [];
            for (let k in filter) {
                if (k.startsWith("$and")) {
                    r.push("(" + Object.entries(filter[k]).map(f => {
                        let a = [];
                        a[f[0]] = f[1];
                        return SQLUtility.filterToSQL(null, a, array, idFieldName, BASE)
                    }).join(" AND ") + ")");
                }
                else if (k.startsWith("$or")) {
                    r.push("(" + Object.entries(filter[k]).map(f => {
                        let a = [];
                        a[f[0]] = f[1];
                        return SQLUtility.filterToSQL(null, a, array, idFieldName, BASE)
                    }).join(" OR ") + ")");
                }
                else if (k.startsWith("$not")) {
                    r.push("(NOT (" + SQLUtility.filterToSQL(null, filter[k], array, idFieldName, BASE) + "))");
                }
                else {
                    if (k.startsWith("$")) {
                        logger.error(`不支持的过滤器类型${k}。`);
                        continue;
                    } else {
                        r.push(SQLUtility.filterToSQL(k, filter[k], array, idFieldName, BASE))
                    }
                }
            }
            return r.join(" AND ");
        }
        else {
            key = SQLUtility.antiSqlInject(key);
            if (key == "id") {
                key = idFieldName;
            }
            if (typeof filter == "object") {
                if (filter instanceof RegExp) {
                    array.push(filter.source);
                    return `(${key} REGEXP ?)`;
                } else if (filter instanceof Date) {
                    array.push(filter);
                    return `${key} = ?`;
                } else {
                    let r = [];
                    for (let k in filter) {
                        //if(filter[k] instanceof Date){
                        //    filter[k] = ((new Date(filter[k] - filter[k].getTimezoneOffset() * 1000 * 60).toISOString()).slice(0, 19).replace("T", " "));
                        //}
                        if (k.startsWith("$")) {
                            if (k.startsWith("$or")) {
                                r.push("(" + Object.entries(filter[k]).map(f => {
                                    let a = [];
                                    a[f[0]] = f[1];
                                    return SQLUtility.filterToSQL(key, a, array, idFieldName, BASE)
                                }).join(" OR ") + ")")
                            }
                            else if (k.startsWith("$and")) {
                                r.push("(" + Object.entries(filter[k]).map(f => {
                                    let a = [];
                                    a[f[0]] = f[1];
                                    return SQLUtility.filterToSQL(key, a, array, idFieldName, BASE)
                                }).join(" AND ") + ")")
                            } else if (k.startsWith("$not")) {
                                r.push("(NOT " + SQLUtility.filterToSQL(key, filter[k], array, idFieldName, BASE) + ")");
                            } else if (k.startsWith("$eq")) {
                                r.push(`${BASE}\`${key}\` = ?`);
                                array.push(filter[k]);
                            }
                            else if (k.startsWith("$ne")) {
                                r.push(`${BASE}\`${key}\` != ?`);
                                array.push(filter[k]);
                            } else if (k.startsWith("$gte")) {
                                r.push(`${BASE}\`${key}\` >= ?`);
                                array.push(filter[k]);
                            } else if (k.startsWith("$gt")) {
                                r.push(`${BASE}\`${key}\` > ?`);
                                array.push(filter[k]);
                            }
                            else if (k.startsWith("$lte")) {
                                r.push(`${BASE}\`${key}\` <= ?`);
                                array.push(filter[k]);
                            } else if (k.startsWith("$lt")) {
                                r.push(`${BASE}\`${key}\` < ?`);
                                array.push(filter[k]);
                            }
                            else if (k.startsWith("$in")) {
                                r.push(`${BASE}\`${key}\` IN ?`);
                                array.push("(" + filter[k].map(x => `\`${x}\``).concat(",") + ")");
                            }
                            else if (k.startsWith("$nin")) {
                                r.push(`${BASE}\`${key}\` NOT IN ?`);
                                array.push("(" + filter[k].map(x => `\`${x}\``).concat(",") + ")");
                            }
                            else if (k.startsWith("$contains")) {
                                r.push(`${BASE}\`${key}\` LIKE ?`);
                                array.push(`%${filter[k]}%`);
                            }
                            else if (k.startsWith("$ncontains")) {
                                r.push(`${BASE}\`${key}\` NOT LIKE ?`);
                                array.push(`%${filter[k]}%`);
                            }
                            else if (k.startsWith("$start")) {
                                r.push(`${BASE}\`${key}\` LIKE ?`);
                                array.push(`${filter[k]}%`);
                            }
                            else if (k.startsWith("$end")) {
                                r.push(`${BASE}\`${key}\` LIKE ?`);
                                array.push(`%${filter[k]}`);
                            }
                            else if (i.startsWith("$regex")) {
                                r.push(`${BASE}\`${key}\` REGEXP ?`);
                                array.push(filter.source);
                            }
                        }
                    }
                    return "(" + r.join(" AND ") + ")";
                }
            } else {
                array.push(filter);
                return `${BASE}\`${key}\` = ?`;
            }
        }
    }

    static genSqlSuffix(param, array, IdName, BASE="") {
        let sql = "";
        try {
            if (param.id) {
                sql += ` WHERE ${BASE}\`${IdName}\`=?`;
                array.push(param.id);
            } else if (param.filter) {
                sql += " WHERE " + SQLUtility.filterToSQL(null, param.filter, array, IdName, BASE);
            }
            if (param.orderBy) {
                sql += ` ORDER BY ${BASE}\`${SQLUtility.antiSqlInject(param.orderBy)}\``;
                if (param.orderDesc) {
                    sql += " DESC";
                }
            }
            let offset = 1 * (param.offset || 0) + 1 * param.page * param.limit;

            if (param.limit && !isNaN(param.limit)) {
                sql += ` LIMIT ${param.limit}`;
            }
            if (offset) {
                sql += ` OFFSET ${offset}`;
            }
        } catch (e) {
            console.trace(e);
        }
        return sql;
    }

    static antiSqlInject(str) {
        return str.replace(/[`'"\\]/g, "");
    }
}