Views and cameras
=================

.. currentmodule:: cityview

Both widgets take a list of layers. Choose ``theme="light"`` or
``theme="dark"`` and set dimensions in pixels or CSS units, for example
``width="100%", height=600``. Pass a camera state as ``initial_view_state``
to set the starting view. Read ``view.view_state`` for the current camera.

VirtualView
-----------

.. autoclass:: VirtualView

   Display a standalone scene. Geographic input uses latitude, longitude,
   height. For east, north, height in metres, set ``coordinate_system="local"``.

   .. automethod:: fly_to

      Move the camera to a new position looking at the given target.

.. autoclass:: VirtualViewState

   Supply two distinct three-dimensional points with finite coordinates.

MapView
-------

.. autoclass:: MapView

   Overlay geographic data on a map. Set ``map_style`` to a style URL to
   override the theme's basemap. The deprecated ``map_provider`` and
   ``api_keys`` arguments have no effect.

   .. automethod:: fly_to

      Navigate to a geographic centre, optionally changing the zoom and orientation.

.. autoclass:: MapViewState

   Latitude and longitude are in degrees. Pitch ranges from 0 to 85 degrees.

.. code-block:: python

   camera = cv.MapViewState(latitude=35.629, longitude=139.776, zoom=16)
   view = cv.MapView(layers=[buildings], initial_view_state=camera)
   view

Shared controls
---------------

.. currentmodule:: cityview.view

.. automethod:: BaseView.fit_bounds

   Frame the loaded data.

.. automethod:: BaseView.reset_camera

   Restore the starting view.

.. automethod:: BaseView.focus

   Move the camera to an object. With multiple layers, specify the layer ID
   for both ``focus`` and ``select``.

.. automethod:: BaseView.select

   Add an object to ``view.selected_objects``. Each entry contains
   ``layerId`` and ``objectId``.

.. automethod:: BaseView.clear_selection

   Remove all selected objects.

.. automethod:: BaseView.on_click

   Pass the same callback with ``remove=True`` to unregister it.

.. automethod:: BaseView.batch_update

.. automethod:: BaseView.update

   Call after editing a list or dictionary in place. Assigning a new
   ``view.layers`` list triggers an update automatically.
