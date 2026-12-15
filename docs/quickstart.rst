Quickstart
==========

Install CityView in your notebook kernel with ``%pip install cityview``.
Save :download:`daiba_sta.city.jsonl <../packages/three-cityjson/public/sample/daiba_sta.city.jsonl>`
next to your notebook, then run the cells in order.

Load the buildings
------------------

.. jupyter-execute::
   :hide-code:

   from pathlib import Path
   import os
   root = next(p for p in [Path.cwd(), *Path.cwd().parents] if (p / "packages/three-cityjson").exists())
   os.chdir(root / "packages/three-cityjson/public/sample")

.. jupyter-execute::

   from pathlib import Path
   import cityview as cv

   data = Path("daiba_sta.city.jsonl").read_text(encoding="utf-8")
   buildings = cv.CityJSONLayer("buildings", data=data, format="cityjsonseq")
   scene = cv.VirtualView(layers=[buildings])
   scene

For a single CityJSON document, read the file the same way and omit
``format``. The default is ``"cityjson"``.

Colour by height
----------------

In a live notebook, changing a layer updates every view that displays it.
Group changes to send a single update to the scene.

.. jupyter-execute::

   with scene.batch_update():
       buildings.opacity = 0.85
       buildings.fill_color = cv.ContinuousColor(
           field="measured_height", domain=(0, 100)
       )

Show the same layer on a map
----------------------------

.. jupyter-execute::

   view = cv.MapView(layers=[buildings], theme="dark")
   view

The map uses online tiles. In a live notebook, click a building and run
the next cell to centre the camera on it. The examples on this page have
no running Python kernel.

.. code-block:: python

   if view.selected_objects:
       selected = view.selected_objects[0]
       view.focus(selected["objectId"], layer=selected["layerId"])

To return to the full scene, run ``view.clear_selection()`` followed by
``view.fit_bounds()``. See :doc:`views` for camera controls and :doc:`layers`
for custom palettes and remote files.
