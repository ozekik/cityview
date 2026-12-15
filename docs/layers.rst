Layers and colours
==================

.. currentmodule:: cityview

CityJSONLayer
-------------

.. autoclass:: CityJSONLayer

   Choose one source. Pass a string or dictionary as ``data`` for CityJSON,
   or pass newline-delimited text with ``format="cityjsonseq"``.
   To fetch data in the browser, supply ``url`` instead.

   Give each layer a unique ``id`` for selection and camera controls.
   Set ``visible=False`` to hide it or adjust ``opacity`` from 0 to 1.
   Use a hex string such as ``"#3377bb"`` for a uniform ``fill_color``,
   or choose a colour scale below.

Remote tiles
~~~~~~~~~~~~

With :class:`MapView`, specify ``bounds`` in degrees in west, south, east,
north order to load a tile when it intersects the viewport. The URL below
assumes the file is served from the notebook server's tiles directory.

.. code-block:: python

   import cityview as cv

   tile = cv.CityJSONLayer(
       "daiba",
       url="/files/tiles/daiba_sta.city.jsonl",
       format="cityjsonseq",
       bounds=(139.76, 35.61, 139.79, 35.64),
       lod_by_distance={500: 2, 2000: 1},
   )
   view = cv.MapView(layers=[tile])
   view

This limits the level of detail to 2 from 500 metres and 1 from 2,000
metres. Inspect ``view.layer_status`` for loading errors.

ContinuousColor
---------------

.. autoclass:: ContinuousColor

   Map a numeric attribute to an increasing pair of finite limits.
   Use the default viridis palette or supply at least two colours.

.. code-block:: python

   buildings.fill_color = cv.ContinuousColor(
       field="measured_height", domain=(0, 100), palette=("#ffffcc", "#800026")
   )

CategoricalColor
----------------

.. autoclass:: CategoricalColor

   Match attribute values to colours by key. Use ``default`` as a fallback.

.. code-block:: python

   buildings.fill_color = cv.CategoricalColor(
       field="usage",
       colors={"residential": "#4daf4a", "commercial": "#377eb8"},
       default="#cccccc",
   )
