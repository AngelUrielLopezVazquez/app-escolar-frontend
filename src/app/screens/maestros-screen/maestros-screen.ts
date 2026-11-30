import { Component, inject, OnInit, ViewChild } from '@angular/core';
import { MatPaginator } from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { PageHeader } from '../../partials/page-header/page-header';
import { AuthService } from '../../services/auth-service';
import { MaestrosService } from '../../services/maestros-service';
import { NotificationService } from '../../services/tools/notification-service';
import { MaestroApi } from '../../interfaces/usuarios.interfaces';
import { MatSort } from '@angular/material/sort';

@Component({
  selector: 'app-maestros-screen',
  imports: [...SHARED_IMPORTS, PageHeader, MatSort],
  templateUrl: './maestros-screen.html',
  styleUrl: './maestros-screen.scss',
})
export class MaestrosScreen implements OnInit {
  private authService = inject(AuthService);
  private maestrosService = inject(MaestrosService);
  private notificationService = inject(NotificationService);
  private router = inject(Router);

  public name_user: string = '';
  public rol: string = '';
  public cargando: boolean = false;

  public displayedColumns: string[] = [
    'id_trabajador',
    'nombre',
    'apellidos',
    'email',
    'fecha_nacimiento',
    'telefono',
    'rfc',
    'cubiculo',
    'area_investigacion',
    'editar',
    'eliminar'
  ];

  public dataSource = new MatTableDataSource<MaestroApi>([]);

  // La tabla está dentro de un @if, por eso el paginador se asigna cuando aparece en la vista
  @ViewChild(MatPaginator) set paginator(paginator: MatPaginator | undefined) {
    if (paginator) {
      this.dataSource.paginator = paginator;
    }
  }

  public filtro: string = '';

  // Igual que el paginador: la tabla está dentro de un @if, por eso el ordenamiento se asigna cuando aparece
  @ViewChild(MatSort) set sort(sort: MatSort | undefined) {
    if (sort) {
      this.dataSource.sort = sort;
    }
  }

  ngOnInit(): void {
    // Configuración del ordenamiento y filtrado de la tabla
    this.dataSource.sortingDataAccessor = (item: MaestroApi, columna: string) => {
      switch (columna) {
        case 'id_trabajador':
          return Number(item.id_trabajador);
        case 'nombre':
          return item.user.first_name.toLowerCase();
        case 'apellidos':
          return item.user.last_name.toLowerCase();
        default:
          return (item as any)[columna];
      }
    };

    // Configuración del filtrado: se busca en id_trabajador, nombre, apellidos y correo electrónico      
    this.dataSource.filterPredicate = (item: MaestroApi, filtro: string) => {
      const texto = `${item.id_trabajador} ${item.user.first_name} ${item.user.last_name} ${item.user.email}`.toLowerCase();
      return texto.includes(filtro);
    };

    this.name_user = this.authService.getUserCompleteName();
    this.rol = this.authService.getUserRole();
    this.obtenerMaestros();
  }

  public obtenerMaestros(): void {
    this.cargando = true;
    this.maestrosService.obtenerListaMaestros().subscribe({
      next: (response) => {
        this.dataSource.data = response;
        this.cargando = false;
      },
      error: () => {
        this.cargando = false;
        this.notificationService.error('No se pudo obtener la lista de maestros');
      }
    });
  }

  // idMaestro identifica el registro; idUsuario es la cuenta asociada, que es la que se guarda en la sesión
  public goEditar(idMaestro: number, idUsuario: number): void {
    const userId = Number(this.authService.getUserId());

    if (this.rol === 'administrador' || (this.rol === 'maestro' && userId === idUsuario)) {
      // La ruta de edición se habilitará cuando se implemente la actualización
      this.router.navigate(['registro-usuarios', 'maestro', idMaestro]);
    } else {
      this.notificationService.error('No tienes permisos para editar este maestro');
    }
  }

  public delete(idMaestro: number, idUsuario: number): void {
    // Pendiente: confirmar y llamar al servicio de eliminación
  }

  // Se ejecuta con cada tecla escrita en el campo de búsqueda
  public applyFilter(event: Event): void {
    const valor = (event.target as HTMLInputElement).value;
    this.filtro = valor.trim();
    this.dataSource.filter = this.filtro.toLowerCase();

    // Al filtrar se regresa a la primera página para no quedar en una página vacía
    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }
}
