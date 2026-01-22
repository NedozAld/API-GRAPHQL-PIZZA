const { db } = require('../config/db-conection');

const pizzaResolver = {
    Query: {
        Pizzas: async (root, { id }) => {
            if (id === undefined) {
                return db.any('SELECT * FROM pizzas');
            } else {
                const pizza = await db.oneOrNone('SELECT * FROM pizzas WHERE piz_id = $1', [id]);
                return pizza ? [pizza] : [];
            }
        },
        Ingredientes: async (root, { id }) => {
            if (id === undefined) {
                return db.any('SELECT * FROM ingredientes');
            } else {
                const ingrediente = await db.oneOrNone('SELECT * FROM ingredientes WHERE ing_id = $1', [id]);
                return ingrediente ? [ingrediente] : [];
            }
        },
        PizzaIngredientes: async (root, { piz_id, ing_id }) => {
            let query = 'SELECT * FROM pizza_ingredientes';
            const params = [];
            if (piz_id !== undefined && ing_id !== undefined) {
                query += ' WHERE piz_id = $1 AND ing_id = $2';
                params.push(piz_id, ing_id);
            } else if (piz_id !== undefined) {
                query += ' WHERE piz_id = $1';
                params.push(piz_id);
            } else if (ing_id !== undefined) {
                query += ' WHERE ing_id = $1';
                params.push(ing_id);
            }
            return db.any(query, params);
        }

    },
    Pizza: {
        async ingredientes(pizza) {
            const response = await db.any(`
                SELECT i.*, pi.pi_quantity FROM ingredientes i
                INNER JOIN pizza_ingredientes pi ON i.ing_id = pi.ing_id
                WHERE pi.piz_id = $1
            `, [pizza.piz_id]);
            // Devuelve los ingredientes con la cantidad
            return response;
        },
            async total_calorias(pizza) {
                const result = await db.oneOrNone(`
                    SELECT COALESCE(SUM(i.ing_calories), 0) AS total
                    FROM ingredientes i
                    INNER JOIN pizza_ingredientes pi ON i.ing_id = pi.ing_id
                    WHERE pi.piz_id = $1
                `, [pizza.piz_id]);
                return result ? parseFloat(result.total) : 0;
            }
    },
    Mutation: {
        async createPizza(root, { input }) {
            const { piz_name, piz_description, piz_state } = input;
            try {
                const newPizza = await db.one(`
                    INSERT INTO pizzas (piz_name, piz_description, piz_state)
                    VALUES ($1, $2, $3)
                    RETURNING *
                `, [piz_name, piz_description, piz_state]);
                return newPizza;
            } catch (error) {
                throw new Error('Error al crear la pizza: ' + error.message);
            }
        }
        ,
        async updatePizza(root, { id, input }) {
            const { piz_name, piz_description, piz_state } = input;
            try {
                const updatedPizza = await db.oneOrNone(`
                    UPDATE pizzas
                    SET piz_name = $1, piz_description = $2, piz_state = $3
                    WHERE piz_id = $4
                    RETURNING *
                `, [piz_name, piz_description, piz_state, id]);
                if (!updatedPizza) throw new Error('Pizza no encontrada');
                return updatedPizza;
            } catch (error) {
                throw new Error('Error al actualizar la pizza: ' + error.message);
            }
        },
        async deletePizza(root, { id }) {
            try {
                const deleted = await db.result(`
                    DELETE FROM pizzas WHERE piz_id = $1
                `, [id]);
                if (deleted.rowCount === 0) throw new Error('Pizza no encontrada');
                return 'Pizza eliminada correctamente';
            } catch (error) {
                throw new Error('Error al eliminar la pizza: ' + error.message);
            }
        }
        ,
        async createIngrediente(root, { input }) {
            const { ing_name, ing_calories, ing_state } = input;
            try {
                const ingrediente = await db.one(`
                    INSERT INTO ingredientes (ing_name, ing_calories, ing_state)
                    VALUES ($1, $2, $3)
                    RETURNING *
                `, [ing_name, ing_calories, ing_state]);
                return ingrediente;
            } catch (error) {
                throw new Error('Error al crear el ingrediente: ' + error.message);
            }
        },
        async updateIngrediente(root, { id, input }) {
            const { ing_name, ing_calories, ing_state } = input;
            try {
                const updated = await db.oneOrNone(`
                    UPDATE ingredientes
                    SET ing_name = $1, ing_calories = $2, ing_state = $3
                    WHERE ing_id = $4
                    RETURNING *
                `, [ing_name, ing_calories, ing_state, id]);
                if (!updated) throw new Error('Ingrediente no encontrado');
                return updated;
            } catch (error) {
                throw new Error('Error al actualizar el ingrediente: ' + error.message);
            }
        },
        async deleteIngrediente(root, { id }) {
            try {
                const deleted = await db.result(`
                    DELETE FROM ingredientes WHERE ing_id = $1
                `, [id]);
                if (deleted.rowCount === 0) throw new Error('Ingrediente no encontrado');
                return 'Ingrediente eliminado correctamente';
            } catch (error) {
                throw new Error('Error al eliminar el ingrediente: ' + error.message);
            }
        },
        async createPizzaIngrediente(root, { input }) {
            const { piz_id, ing_id, pi_quantity } = input;
            try {
                const pizzaIngrediente = await db.one(`
                    INSERT INTO pizza_ingredientes (piz_id, ing_id, pi_quantity)
                    VALUES ($1, $2, $3)
                    RETURNING *
                `, [piz_id, ing_id, pi_quantity]);
                return pizzaIngrediente;
            } catch (error) {
                throw new Error('Error al asignar ingrediente a pizza: ' + error.message);
            }
        },
        async updatePizzaIngrediente(root, { piz_id, ing_id, pi_quantity }) {
            try {
                const updated = await db.oneOrNone(`
                    UPDATE pizza_ingredientes
                    SET pi_quantity = $1
                    WHERE piz_id = $2 AND ing_id = $3
                    RETURNING *
                `, [pi_quantity, piz_id, ing_id]);
                if (!updated) throw new Error('Relación pizza-ingrediente no encontrada');
                return updated;
            } catch (error) {
                throw new Error('Error al actualizar la relación pizza-ingrediente: ' + error.message);
            }
        },
        async deletePizzaIngrediente(root, { piz_id, ing_id }) {
            try {
                const deleted = await db.result(`
                    DELETE FROM pizza_ingredientes WHERE piz_id = $1 AND ing_id = $2
                `, [piz_id, ing_id]);
                if (deleted.rowCount === 0) throw new Error('Relación pizza-ingrediente no encontrada');
                return 'Ingrediente eliminado de la pizza correctamente';
            } catch (error) {
                throw new Error('Error al eliminar ingrediente de la pizza: ' + error.message);
            }
        }
    }
};

module.exports = pizzaResolver;