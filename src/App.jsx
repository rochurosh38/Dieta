import { useEffect, useMemo, useState } from 'react'
import './App.css'

const STORAGE_KEY = 'dieta_app_state_v1'

const initialData = {
  categories: [
    { id: 'cat-lacteos', nombre: 'Lácteos', parentId: null, tipo: 'categoria' },
    { id: 'cat-leche', nombre: 'Leche', parentId: 'cat-lacteos', tipo: 'categoria' },
    {
      id: 'cat-leche-almendras',
      nombre: 'Leche de almendras',
      parentId: 'cat-leche',
      tipo: 'categoria',
    },
    {
      id: 'cat-leche-descremada',
      nombre: 'Leche descremada',
      parentId: 'cat-leche',
      tipo: 'categoria',
    },
    { id: 'cat-cereales', nombre: 'Cereales', parentId: null, tipo: 'categoria' },
    {
      id: 'cat-cereales-avena',
      nombre: 'Avena',
      parentId: 'cat-cereales',
      tipo: 'categoria',
    },
  ],
  ingredients: [
    {
      id: 'ing-serenisima-descremada',
      nombre: 'Leche descremada Serenísima',
      parentId: 'cat-leche-descremada',
      calorias: 35,
      unidadBase: 'ml',
      cantidadBase: 100,
      notas: 'Baja en grasa',
    },
    {
      id: 'ing-ilolay-descremada',
      nombre: 'Leche descremada Ilolay',
      parentId: 'cat-leche-descremada',
      calorias: 35,
      unidadBase: 'ml',
      cantidadBase: 100,
      notas: '',
    },
    {
      id: 'ing-almendras-marca',
      nombre: 'Leche de almendras Marca Serenísima',
      parentId: 'cat-leche-almendras',
      calorias: 24,
      unidadBase: 'ml',
      cantidadBase: 100,
      notas: 'Sin azúcar',
    },
    {
      id: 'ing-avena',
      nombre: 'Avena arrollada',
      parentId: 'cat-cereales-avena',
      calorias: 389,
      unidadBase: 'g',
      cantidadBase: 100,
      notas: '',
    },
  ],
  recipes: [
    {
      id: 'rec-licuado',
      nombre: 'Licuado simple',
      ingredientes: [
        { id: 'ri-1', ingredientId: 'ing-serenisima-descremada', cantidad: 200, unidad: 'ml' },
        { id: 'ri-2', ingredientId: 'ing-avena', cantidad: 30, unidad: 'g' },
      ],
    },
  ],
}

function useLocalState() {
  const [state, setState] = useState(() => {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return initialData
    try {
      return JSON.parse(raw)
    } catch {
      return initialData
    }
  })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  return [state, setState]
}

const unitGroups = {
  masa: {
    g: 1,
    kg: 1000,
  },
  volumen: {
    ml: 1,
    l: 1000,
    cucharadita: 5,
    cucharada: 15,
    taza: 240,
  },
  unidad: {
    unidad: 1,
  },
}

function getUnitGroup(unit) {
  if (!unit) return null
  if (unit in unitGroups.masa) return 'masa'
  if (unit in unitGroups.volumen) return 'volumen'
  if (unit in unitGroups.unidad) return 'unidad'
  return null
}

function convertToBaseUnit(value, fromUnit, toUnit) {
  const normalizedFrom = fromUnit?.toLowerCase().trim()
  const normalizedTo = toUnit?.toLowerCase().trim()
  const fromGroup = getUnitGroup(normalizedFrom)
  const toGroup = getUnitGroup(normalizedTo)
  if (!fromGroup || !toGroup || fromGroup !== toGroup) return null
  const fromFactor = unitGroups[fromGroup][normalizedFrom]
  const toFactor = unitGroups[toGroup][normalizedTo]
  if (!fromFactor || !toFactor) return null
  const valueInBase = value * fromFactor
  return valueInBase / toFactor
}

function buildCategoryMap(categories) {
  const map = new Map()
  categories.forEach((cat) => {
    map.set(cat.id, { ...cat, children: [], ingredients: [] })
  })
  categories.forEach((cat) => {
    if (cat.parentId && map.has(cat.parentId)) {
      map.get(cat.parentId).children.push(map.get(cat.id))
    }
  })
  return map
}

function buildIngredientOptions(categories, ingredients) {
  const catMap = new Map(categories.map((c) => [c.id, c]))
  const buildPath = (catId) => {
    const names = []
    let current = catMap.get(catId)
    while (current) {
      names.unshift(current.nombre)
      current = current.parentId ? catMap.get(current.parentId) : null
    }
    return names.join(' → ')
  }
  return ingredients.map((ing) => ({
    ...ing,
    path: buildPath(ing.parentId),
  }))
}

function Navbar({ page, onNavigate }) {
  return (
    <nav className="navbar">
      <div className="brand">
        Dieta · Ingredientes y Recetas
      </div>
      <div className="nav-links">
        <button
          className={page === 'ingredientes' ? 'active' : ''}
          onClick={() => onNavigate('ingredientes')}
        >
          Ingredientes
        </button>
        <button
          className={page === 'recetas' ? 'active' : ''}
          onClick={() => onNavigate('recetas')}
        >
          Recetas
        </button>
      </div>
    </nav>
  )
}

function EditableCell({ value, onSave, type = 'text', placeholder }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value ?? '')

  useEffect(() => {
    setDraft(value ?? '')
  }, [value])

  const commit = () => {
    setEditing(false)
    onSave(draft)
  }

  if (!editing) {
    return (
      <button className="editable" onClick={() => setEditing(true)}>
        {value === '' || value === null || value === undefined ? (
          <span className="muted">{placeholder || 'Editar'}</span>
        ) : (
          value
        )}
      </button>
    )
  }

  return (
    <input
      className="editable-input"
      type={type}
      value={draft}
      onChange={(e) => setDraft(type === 'number' ? e.target.value : e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit()
        if (e.key === 'Escape') setEditing(false)
      }}
      placeholder={placeholder}
      autoFocus
    />
  )
}

function IngredientTree({
  categories,
  ingredients,
  onAddCategory,
  onAddSubcategory,
  onAddIngredient,
  onUpdateCategory,
  onUpdateIngredient,
  onDeleteCategory,
  onDeleteIngredient,
  expandedIds,
  onToggleExpand,
  filterText,
}) {
  const map = useMemo(() => buildCategoryMap(categories), [categories])

  const ingredientByCategory = useMemo(() => {
    const grouped = new Map()
    ingredients.forEach((ing) => {
      if (!grouped.has(ing.parentId)) grouped.set(ing.parentId, [])
      grouped.get(ing.parentId).push(ing)
    })
    return grouped
  }, [ingredients])

  const rootCategories = Array.from(map.values()).filter((cat) => !cat.parentId)

  const matchesFilter = (text) => {
    if (!filterText) return true
    return text.toLowerCase().includes(filterText.toLowerCase())
  }

  const categoryHasMatch = (category) => {
    if (matchesFilter(category.nombre)) return true
    const ingList = ingredientByCategory.get(category.id) || []
    if (ingList.some((ing) => matchesFilter(ing.nombre))) return true
    return category.children.some((child) => categoryHasMatch(child))
  }

  const renderCategory = (category, depth) => {
    const isExpanded = expandedIds.has(category.id)
    const show = categoryHasMatch(category)
    if (!show) return null

    const ingList = ingredientByCategory.get(category.id) || []

    return (
      <div key={category.id} className="tree-node">
        <div className="tree-row" style={{ paddingLeft: `${depth * 20}px` }}>
          <button
            className="expand"
            onClick={() => onToggleExpand(category.id)}
            aria-label="Expandir o colapsar"
          >
            {isExpanded ? '▾' : '▸'}
          </button>
          <EditableCell
            value={category.nombre}
            onSave={(value) => onUpdateCategory(category.id, { nombre: value })}
          />
          <div className="tree-actions">
            <button onClick={() => onAddSubcategory(category.id)}>Agregar subcategoría</button>
            <button onClick={() => onAddIngredient(category.id)}>Agregar ingrediente</button>
            <button className="danger" onClick={() => onDeleteCategory(category.id)}>
              Eliminar
            </button>
          </div>
        </div>
        {isExpanded && (
          <div>
            {category.children
              .sort((a, b) => a.nombre.localeCompare(b.nombre))
              .map((child) => renderCategory(child, depth + 1))}
            {ingList.map((ing) => (
              <div key={ing.id} className="tree-row" style={{ paddingLeft: `${(depth + 1) * 20}px` }}>
                <span className="ingredient-badge">Ingrediente</span>
                <EditableCell
                  value={ing.nombre}
                  onSave={(value) => onUpdateIngredient(ing.id, { nombre: value })}
                />
                <EditableCell
                  value={ing.calorias}
                  type="number"
                  onSave={(value) => onUpdateIngredient(ing.id, { calorias: Number(value) || 0 })}
                  placeholder="Calorías"
                />
                <EditableCell
                  value={ing.cantidadBase}
                  type="number"
                  onSave={(value) =>
                    onUpdateIngredient(ing.id, { cantidadBase: Number(value) || 0 })
                  }
                  placeholder="Cantidad base"
                />
                <EditableCell
                  value={ing.unidadBase}
                  onSave={(value) => onUpdateIngredient(ing.id, { unidadBase: value })}
                  placeholder="Unidad base"
                />
                <EditableCell
                  value={ing.notas}
                  onSave={(value) => onUpdateIngredient(ing.id, { notas: value })}
                  placeholder="Notas"
                />
                <button className="danger" onClick={() => onDeleteIngredient(ing.id)}>
                  Eliminar
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (rootCategories.length === 0) {
    return <p className="muted">No hay categorías todavía.</p>
  }

  return <div className="tree">{rootCategories.map((cat) => renderCategory(cat, 0))}</div>
}

function IngredientesPage({
  categories,
  ingredients,
  setCategories,
  setIngredients,
  expandedIds,
  setExpandedIds,
}) {
  const [filterText, setFilterText] = useState('')

  const addCategory = () => {
    const id = `cat-${crypto.randomUUID()}`
    setCategories((prev) => [
      ...prev,
      { id, nombre: 'Nueva categoría', parentId: null, tipo: 'categoria' },
    ])
    setExpandedIds((prev) => new Set(prev).add(id))
  }

  const addSubcategory = (parentId) => {
    const id = `cat-${crypto.randomUUID()}`
    setCategories((prev) => [
      ...prev,
      { id, nombre: 'Nueva subcategoría', parentId, tipo: 'categoria' },
    ])
    setExpandedIds((prev) => new Set(prev).add(parentId).add(id))
  }

  const addIngredient = (parentId) => {
    const id = `ing-${crypto.randomUUID()}`
    setIngredients((prev) => [
      ...prev,
      {
        id,
        nombre: 'Nuevo ingrediente',
        parentId,
        calorias: 0,
        unidadBase: 'g',
        cantidadBase: 100,
        notas: '',
      },
    ])
    setExpandedIds((prev) => new Set(prev).add(parentId))
  }

  const updateCategory = (id, changes) => {
    setCategories((prev) => prev.map((cat) => (cat.id === id ? { ...cat, ...changes } : cat)))
  }

  const updateIngredient = (id, changes) => {
    setIngredients((prev) => prev.map((ing) => (ing.id === id ? { ...ing, ...changes } : ing)))
  }

  const deleteCategory = (id) => {
    const toDelete = new Set([id])
    const collect = (parentId) => {
      categories.forEach((cat) => {
        if (cat.parentId === parentId) {
          toDelete.add(cat.id)
          collect(cat.id)
        }
      })
    }
    collect(id)

    setCategories((prev) => prev.filter((cat) => !toDelete.has(cat.id)))
    setIngredients((prev) => prev.filter((ing) => !toDelete.has(ing.parentId)))
    setExpandedIds((prev) => {
      const next = new Set(prev)
      toDelete.forEach((item) => next.delete(item))
      return next
    })
  }

  const deleteIngredient = (id) => {
    setIngredients((prev) => prev.filter((ing) => ing.id !== id))
  }

  const toggleExpand = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <h1>Ingredientes</h1>
          <p>Gestioná categorías e ingredientes con calorías y unidades base.</p>
        </div>
        <button className="primary" onClick={addCategory}>
          Agregar categoría
        </button>
      </div>
      <div className="toolbar">
        <input
          type="search"
          placeholder="Buscar ingredientes o categorías"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
        />
        <div className="legend">
          <span className="ingredient-badge">Ingrediente</span>
          <span className="muted">Editable al hacer clic</span>
        </div>
      </div>
      <IngredientTree
        categories={categories}
        ingredients={ingredients}
        onAddCategory={addCategory}
        onAddSubcategory={addSubcategory}
        onAddIngredient={addIngredient}
        onUpdateCategory={updateCategory}
        onUpdateIngredient={updateIngredient}
        onDeleteCategory={deleteCategory}
        onDeleteIngredient={deleteIngredient}
        expandedIds={expandedIds}
        onToggleExpand={toggleExpand}
        filterText={filterText}
      />
    </section>
  )
}

function RecipeForm({
  onSave,
  onCancel,
  categories,
  ingredients,
  initialRecipe,
}) {
  const categoriesByParent = useMemo(() => {
    const grouped = new Map()
    categories.forEach((cat) => {
      const parentKey = cat.parentId ?? 'root'
      if (!grouped.has(parentKey)) grouped.set(parentKey, [])
      grouped.get(parentKey).push(cat)
    })
    grouped.forEach((list) => list.sort((a, b) => a.nombre.localeCompare(b.nombre)))
    return grouped
  }, [categories])

  const categoryMap = useMemo(() => new Map(categories.map((cat) => [cat.id, cat])), [categories])
  const ingredientMap = useMemo(() => new Map(ingredients.map((ing) => [ing.id, ing])), [ingredients])

  const buildCategoryPath = (ingredientId) => {
    const ingredient = ingredientMap.get(ingredientId)
    if (!ingredient) return []
    const path = []
    let current = categoryMap.get(ingredient.parentId)
    while (current) {
      path.unshift(current.id)
      current = current.parentId ? categoryMap.get(current.parentId) : null
    }
    return path
  }

  const units = ['g', 'kg', 'ml', 'l', 'unidad', 'cucharada', 'cucharadita', 'taza']

  const [nombre, setNombre] = useState(initialRecipe?.nombre || '')
  const [rows, setRows] = useState(() => {
    const baseRows =
      initialRecipe?.ingredientes || [
        {
          id: `ri-${crypto.randomUUID()}`,
          ingredientId: '',
          cantidad: '',
          unidad: '',
          categoryPath: [],
        },
      ]
    return baseRows.map((row) => ({
      ...row,
      categoryPath: row.ingredientId ? buildCategoryPath(row.ingredientId) : row.categoryPath || [],
    }))
  })

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      {
        id: `ri-${crypto.randomUUID()}`,
        ingredientId: '',
        cantidad: '',
        unidad: '',
        categoryPath: [],
      },
    ])
  }

  const updateRow = (id, changes) => {
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, ...changes } : row)))
  }

  const updateCategoryLevel = (rowId, levelIndex, categoryId) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row
        const nextPath = row.categoryPath.slice(0, levelIndex)
        if (categoryId) nextPath[levelIndex] = categoryId
        return {
          ...row,
          categoryPath: nextPath,
          ingredientId: '',
        }
      })
    )
  }

  const removeRow = (id) => {
    setRows((prev) => prev.filter((row) => row.id !== id))
  }

  const handleSave = () => {
    if (!nombre.trim()) {
      alert('El nombre de la receta es obligatorio.')
      return
    }
    const cleanRows = rows.filter((row) => row.ingredientId && row.cantidad && row.unidad)
    if (cleanRows.length === 0) {
      alert('Agregá al menos un ingrediente con cantidad y unidad.')
      return
    }
    onSave({
      ...initialRecipe,
      nombre: nombre.trim(),
      ingredientes: cleanRows.map((row) => ({
        ...row,
        categoryPath: undefined,
        cantidad: Number(row.cantidad),
      })),
    })
  }

  return (
    <div className="card">
      <div className="form-row">
        <label>Nombre de la receta</label>
        <input
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Ej: Panqueques saludables"
        />
      </div>
      <div className="form-row">
        <label>Ingredientes</label>
        <div className="recipe-rows">
          {rows.map((row) => {
            const rootCategories = categoriesByParent.get('root') || []
            const path = row.categoryPath || []
            const currentCategoryId = path.length > 0 ? path[path.length - 1] : null
            const ingredientCandidates = currentCategoryId
              ? ingredients.filter((ing) => ing.parentId === currentCategoryId)
              : []

            return (
              <div key={row.id} className="recipe-row">
                <div className="cascade">
                  <select
                    value={path[0] || ''}
                    onChange={(e) => updateCategoryLevel(row.id, 0, e.target.value || null)}
                  >
                    <option value="">Categoría</option>
                    {rootCategories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.nombre}
                      </option>
                    ))}
                  </select>
                  {path[0] &&
                    Array.from({ length: path.length }).map((_, index) => {
                      const parentId = path[index]
                      const children = categoriesByParent.get(parentId) || []
                      if (children.length === 0) return null
                      const nextValue = path[index + 1] || ''
                      return (
                        <select
                          key={`${row.id}-level-${index + 1}`}
                          value={nextValue}
                          onChange={(e) => updateCategoryLevel(row.id, index + 1, e.target.value || null)}
                        >
                          <option value="">Subcategoría</option>
                          {children.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.nombre}
                            </option>
                          ))}
                        </select>
                      )
                    })}
                </div>
                <select
                  value={row.ingredientId}
                  onChange={(e) => updateRow(row.id, { ingredientId: e.target.value })}
                  disabled={!currentCategoryId || ingredientCandidates.length === 0}
                >
                  <option value="">Ingrediente final</option>
                  {ingredientCandidates.map((ing) => (
                    <option key={ing.id} value={ing.id}>
                      {ing.nombre}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="0"
                  placeholder="Cantidad"
                  value={row.cantidad}
                  onChange={(e) => updateRow(row.id, { cantidad: e.target.value })}
                />
                <select
                  value={row.unidad}
                  onChange={(e) => updateRow(row.id, { unidad: e.target.value })}
                >
                  <option value="">Unidad</option>
                  {units.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
                <button className="danger" onClick={() => removeRow(row.id)}>
                  Eliminar
                </button>
              </div>
            )
          })}
          <button className="secondary" onClick={addRow}>
            Agregar ingrediente
          </button>
        </div>
      </div>
      <div className="form-actions">
        <button className="primary" onClick={handleSave}>
          Guardar receta
        </button>
        {onCancel && (
          <button className="secondary" onClick={onCancel}>
            Cancelar
          </button>
        )}
      </div>
    </div>
  )
}

function RecipeList({ recipes, ingredientOptions, onEdit, onDelete }) {
  const ingredientMap = useMemo(
    () => new Map(ingredientOptions.map((ing) => [ing.id, ing])),
    [ingredientOptions]
  )

  const computeCalories = (row) => {
    const ingredient = ingredientMap.get(row.ingredientId)
    if (!ingredient) return { calories: 0, warning: 'Ingrediente eliminado' }
    const cantidad = Number(row.cantidad)
    if (!cantidad || !row.unidad) return { calories: 0, warning: 'Cantidad incompleta' }

    const converted = convertToBaseUnit(cantidad, row.unidad, ingredient.unidadBase)
    if (converted === null) {
      return { calories: 0, warning: 'No se puede convertir la unidad' }
    }
    if (!ingredient.cantidadBase) {
      return { calories: 0, warning: 'Cantidad base inválida' }
    }
    const calories = (ingredient.calorias * converted) / ingredient.cantidadBase
    return { calories, warning: null }
  }

  if (recipes.length === 0) {
    return <p className="muted">No hay recetas todavía.</p>
  }

  return (
    <div className="recipe-list">
      {recipes.map((recipe) => {
        const rows = recipe.ingredientes
        const rowCalories = rows.map(computeCalories)
        const total = rowCalories.reduce((sum, item) => sum + (item.calories || 0), 0)

        return (
          <div key={recipe.id} className="card">
            <div className="card-header">
              <div>
                <h3>{recipe.nombre}</h3>
                <p className="muted">{rows.length} ingredientes</p>
              </div>
              <div className="card-actions">
                <button onClick={() => onEdit(recipe)}>Editar</button>
                <button className="danger" onClick={() => onDelete(recipe.id)}>
                  Eliminar
                </button>
              </div>
            </div>
            <div className="table">
              <div className="table-row table-header">
                <span>Ingrediente</span>
                <span>Cantidad</span>
                <span>Calorías</span>
                <span>Estado</span>
              </div>
              {rows.map((row, index) => {
                const ingredient = ingredientMap.get(row.ingredientId)
                const result = rowCalories[index]
                return (
                  <div key={row.id} className="table-row">
                    <span>
                      {ingredient ? `${ingredient.path} → ${ingredient.nombre}` : 'Ingrediente eliminado'}
                    </span>
                    <span>
                      {row.cantidad} {row.unidad}
                    </span>
                    <span>{result.calories ? result.calories.toFixed(1) : '0'}</span>
                    <span className={result.warning ? 'warning' : 'success'}>
                      {result.warning || 'OK'}
                    </span>
                  </div>
                )
              })}
            </div>
            <div className="total-row">
              <strong>Total</strong>
              <span>{total.toFixed(1)} calorías</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function RecetasPage({ categories, ingredients, recipes, setRecipes }) {
  const ingredientOptions = useMemo(
    () => buildIngredientOptions(categories, ingredients),
    [categories, ingredients]
  )

  const [editing, setEditing] = useState(null)

  const saveRecipe = (recipe) => {
    if (recipe.id) {
      setRecipes((prev) => prev.map((r) => (r.id === recipe.id ? recipe : r)))
    } else {
      setRecipes((prev) => [
        ...prev,
        { ...recipe, id: `rec-${crypto.randomUUID()}` },
      ])
    }
    setEditing(null)
  }

  const deleteRecipe = (id) => {
    setRecipes((prev) => prev.filter((recipe) => recipe.id !== id))
  }

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <h1>Recetas</h1>
          <p>Creá recetas y calculá calorías automáticamente.</p>
        </div>
      </div>
      <div className="grid">
        <div>
          <h2>{editing ? 'Editar receta' : 'Nueva receta'}</h2>
          <RecipeForm
            categories={categories}
            ingredients={ingredients}
            initialRecipe={editing}
            onSave={saveRecipe}
            onCancel={editing ? () => setEditing(null) : null}
          />
        </div>
        <div>
          <h2>Recetas guardadas</h2>
          <RecipeList
            recipes={recipes}
            ingredientOptions={ingredientOptions}
            onEdit={setEditing}
            onDelete={deleteRecipe}
          />
        </div>
      </div>
    </section>
  )
}

function App() {
  const [state, setState] = useLocalState()
  const [page, setPage] = useState('ingredientes')
  const [expandedIds, setExpandedIds] = useState(() => new Set())

  const setCategories = (updater) => {
    setState((prev) => ({
      ...prev,
      categories: typeof updater === 'function' ? updater(prev.categories) : updater,
    }))
  }

  const setIngredients = (updater) => {
    setState((prev) => ({
      ...prev,
      ingredients: typeof updater === 'function' ? updater(prev.ingredients) : updater,
    }))
  }

  const setRecipes = (updater) => {
    setState((prev) => ({
      ...prev,
      recipes: typeof updater === 'function' ? updater(prev.recipes) : updater,
    }))
  }

  return (
    <div className="app">
      <Navbar page={page} onNavigate={setPage} />
      {page === 'ingredientes' ? (
        <IngredientesPage
          categories={state.categories}
          ingredients={state.ingredients}
          setCategories={setCategories}
          setIngredients={setIngredients}
          expandedIds={expandedIds}
          setExpandedIds={setExpandedIds}
        />
      ) : (
        <RecetasPage
          categories={state.categories}
          ingredients={state.ingredients}
          recipes={state.recipes}
          setRecipes={setRecipes}
        />
      )}
    </div>
  )
}

export default App
